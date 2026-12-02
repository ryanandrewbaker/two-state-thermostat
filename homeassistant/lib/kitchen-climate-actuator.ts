/**
 * Physical actuator reconciliation for Kitchen Auto Climate.
 * Mirrors homeassistant/packages/kitchen_auto_climate.yaml (apply script).
 */

import {
  evaluateFanConfirmation,
  evaluatePhysicalConverged,
  type FanConfirmation,
} from "./kitchen-climate-yaml-templates";
import {
  mapSelectedFanToSensibo,
  type ControllerState,
  type Direction,
} from "./kitchen-climate-state-machine";

export type PhysicalHvacMode = "off" | "heat" | "cool" | "dry" | "fan" | "fan_only";
export type DeferredAction = "none" | "start" | "stop";

export const MIN_CYCLE_SECONDS = 300;

export interface ActuatorInputs {
  controllerState: ControllerState | "off";
  direction: Direction;
  virtualClimateOn: boolean;
  virtualFanOnly: boolean;
  dryActive: boolean;
  selectedFan: string;
  fanModes: string[];
  baseLow: number;
  baseHigh: number;
  manualBoost: boolean;
  actualMode: PhysicalHvacMode;
  actualTarget: number;
  actualFan: string;
  lastPowerOnEpoch: number | null;
  lastPowerOffEpoch: number | null;
  nowEpoch: number;
}

export interface PhysicalIntent {
  desiredMode: PhysicalHvacMode;
  desiredTarget: number | null;
  desiredFan: string;
}

/** First supported Sensibo HVAC mode for card `fan_only` (often `fan`, sometimes `fan_only`). */
export function resolvePhysicalFanHvacMode(availableModes: string[]): PhysicalHvacMode | null {
  const order: PhysicalHvacMode[] = ["fan", "fan_only"];
  const normalized = availableModes.map((m) => m.toLowerCase());
  for (const candidate of order) {
    const index = normalized.indexOf(candidate);
    if (index !== -1) {
      return availableModes[index].toLowerCase() as PhysicalHvacMode;
    }
  }
  return null;
}

export function physicalFanModesMatch(
  desired: PhysicalHvacMode,
  actual: PhysicalHvacMode,
): boolean {
  if (desired === actual) return true;
  if (
    (desired === "fan" || desired === "fan_only") &&
    (actual === "fan" || actual === "fan_only")
  ) {
    return true;
  }
  return false;
}

export function fanRequestSatisfied(
  selectedFan: string,
  actualFan: string,
  availableModes: string[],
): boolean {
  const desiredMapped = mapSelectedFanToSensibo(selectedFan, availableModes);
  return evaluateFanConfirmation(selectedFan, actualFan, desiredMapped).converged;
}

export function shouldIssueFanCommand(
  selectedFan: string,
  actualFan: string,
  _availableModes: string[],
  desiredMapped: string,
): boolean {
  return evaluateFanConfirmation(selectedFan, actualFan, desiredMapped).shouldCommand;
}

export function computePhysicalIntent(input: ActuatorInputs): PhysicalIntent {
  const { controllerState, direction, dryActive, manualBoost, baseLow, baseHigh } =
    input;
  const low = manualBoost && direction === "heat" ? baseLow + 1.0 : baseLow;
  const high = manualBoost && direction === "cool" ? baseHigh - 1.0 : baseHigh;

  let desiredMode: PhysicalHvacMode;
  if (input.virtualFanOnly && input.virtualClimateOn) {
    desiredMode = resolvePhysicalFanHvacMode(input.fanModes) ?? "fan";
  } else if (controllerState === "boost" || controllerState === "maintain") {
    desiredMode = direction;
  } else if (dryActive) {
    desiredMode = "dry";
  } else {
    desiredMode = "off";
  }

  let desiredTarget: number | null = null;
  if (input.virtualFanOnly && input.virtualClimateOn) {
    desiredTarget = null;
  } else if (controllerState === "boost" && direction === "heat") {
    desiredTarget = 28;
  } else if (controllerState === "boost" && direction === "cool") {
    desiredTarget = 18;
  } else if (controllerState === "maintain" && direction === "heat") {
    desiredTarget = Math.min(low + 1.0, 30);
  } else if (controllerState === "maintain" && direction === "cool") {
    desiredTarget = Math.max(high - 1.0, 10);
  }

  const desiredFan =
    desiredMode === "heat" ||
    desiredMode === "cool" ||
    desiredMode === "fan" ||
    desiredMode === "fan_only"
      ? mapSelectedFanToSensibo(input.selectedFan, input.fanModes)
      : "";

  return { desiredMode, desiredTarget, desiredFan };
}

export function isActuatorConverged(
  input: ActuatorInputs,
  intent: PhysicalIntent,
): boolean {
  if (intent.desiredMode === "off") {
    return input.actualMode === "off";
  }

  return evaluatePhysicalConverged({
    desiredMode: intent.desiredMode,
    actualMode: input.actualMode,
    desiredTarget: intent.desiredTarget ?? -999,
    actualTarget: input.actualTarget,
    desiredFan: intent.desiredFan,
    actualFan: input.actualFan,
    selectedFan: input.selectedFan,
    fanModes: input.fanModes,
  });
}

export function secondsSince(
  nowEpoch: number,
  lastEpoch: number | null,
): number | null {
  if (lastEpoch === null || lastEpoch <= 0) return null;
  return nowEpoch - lastEpoch;
}

export function bypassMinCycleForShutdown(input: ActuatorInputs): boolean {
  return !input.virtualClimateOn;
}

export function shouldDeferPhysicalStart(
  input: ActuatorInputs,
  intent: PhysicalIntent,
  minCycleSeconds = MIN_CYCLE_SECONDS,
): boolean {
  if (
    intent.desiredMode !== "heat" &&
    intent.desiredMode !== "cool" &&
    intent.desiredMode !== "fan" &&
    intent.desiredMode !== "fan_only"
  ) {
    return false;
  }
  if (input.actualMode !== "off") return false;
  if (intent.desiredMode === "fan" || intent.desiredMode === "fan_only") {
    return false;
  }
  const sinceOff = secondsSince(input.nowEpoch, input.lastPowerOffEpoch);
  if (sinceOff === null) return false;
  return sinceOff < minCycleSeconds;
}

export function shouldDeferPhysicalShutdown(
  input: ActuatorInputs,
  intent: PhysicalIntent,
  minCycleSeconds = MIN_CYCLE_SECONDS,
): boolean {
  if (intent.desiredMode !== "off") return false;
  if (input.actualMode === "off") return false;
  if (bypassMinCycleForShutdown(input)) return false;
  const sinceOn = secondsSince(input.nowEpoch, input.lastPowerOnEpoch);
  if (sinceOn === null) return false;
  return sinceOn < minCycleSeconds;
}

/** Remaining min-cycle seconds for timer.start after HA restart (timer.restore: false). */
export function minCycleHoldSecondsFromTimestamps(
  input: ActuatorInputs,
  action: Exclude<DeferredAction, "none">,
  minCycleSeconds = MIN_CYCLE_SECONDS,
): number | null {
  return deferredHoldSeconds(input, action, minCycleSeconds);
}

export function deferredHoldSeconds(
  input: ActuatorInputs,
  action: DeferredAction,
  minCycleSeconds = MIN_CYCLE_SECONDS,
): number | null {
  if (action === "start") {
    const sinceOff = secondsSince(input.nowEpoch, input.lastPowerOffEpoch);
    if (sinceOff === null) return null;
    return Math.max(1, minCycleSeconds - sinceOff);
  }
  if (action === "stop") {
    const sinceOn = secondsSince(input.nowEpoch, input.lastPowerOnEpoch);
    if (sinceOn === null) return null;
    return Math.max(1, minCycleSeconds - sinceOn);
  }
  return null;
}

export type ActuatorCommand =
  | { type: "set_hvac_mode"; mode: "heat" | "cool" | "dry" | "fan" | "fan_only" }
  | { type: "set_temperature"; temperature: number }
  | { type: "set_fan_mode"; fanMode: string }
  | { type: "turn_off" }
  | { type: "defer"; action: DeferredAction; holdSeconds: number }
  | { type: "noop" };

export interface PlanOptions {
  runIntent: number;
  currentIntent: number;
  fanRetryAttempt?: number;
}

export function planActuatorCommands(
  input: ActuatorInputs,
  options: PlanOptions,
): ActuatorCommand[] {
  if (options.runIntent !== options.currentIntent) {
    return [{ type: "noop" }];
  }

  if (!isKitchenAcControllable(input.actualMode)) {
    return [{ type: "noop" }];
  }

  const intent = computePhysicalIntent(input);
  if (isActuatorConverged(input, intent)) {
    return [{ type: "noop" }];
  }

  const commands: ActuatorCommand[] = [];

  if (intent.desiredMode === "heat" || intent.desiredMode === "cool") {
    if (shouldDeferPhysicalStart(input, intent)) {
      const hold = deferredHoldSeconds(input, "start");
      if (hold !== null) {
        return [{ type: "defer", action: "start", holdSeconds: hold }];
      }
    }

    if (input.actualMode !== intent.desiredMode) {
      commands.push({ type: "set_hvac_mode", mode: intent.desiredMode });
    }

    if (
      intent.desiredTarget !== null &&
      Math.abs(input.actualTarget - intent.desiredTarget) > 0.1
    ) {
      commands.push({ type: "set_temperature", temperature: intent.desiredTarget });
    }

    if (
      intent.desiredFan !== "" &&
      shouldIssueFanCommand(
        input.selectedFan,
        input.actualFan,
        input.fanModes,
        intent.desiredFan,
      )
    ) {
      commands.push({ type: "set_fan_mode", fanMode: intent.desiredFan });
    }
    return commands;
  }

  if (intent.desiredMode === "fan" || intent.desiredMode === "fan_only") {
    if (shouldDeferPhysicalStart(input, intent)) {
      const hold = deferredHoldSeconds(input, "start");
      if (hold !== null) {
        return [{ type: "defer", action: "start", holdSeconds: hold }];
      }
    }

    if (!physicalFanModesMatch(intent.desiredMode, input.actualMode)) {
      commands.push({ type: "set_hvac_mode", mode: intent.desiredMode });
    }
    if (
      intent.desiredFan !== "" &&
      shouldIssueFanCommand(
        input.selectedFan,
        input.actualFan,
        input.fanModes,
        intent.desiredFan,
      )
    ) {
      commands.push({ type: "set_fan_mode", fanMode: intent.desiredFan });
    }
    return commands;
  }

  if (intent.desiredMode === "dry") {
    if (input.actualMode !== "dry") {
      commands.push({ type: "set_hvac_mode", mode: "dry" });
    }
    return commands;
  }

  if (shouldDeferPhysicalShutdown(input, intent)) {
    const hold = deferredHoldSeconds(input, "stop");
    if (hold !== null) {
      return [{ type: "defer", action: "stop", holdSeconds: hold }];
    }
  }

  if (input.actualMode !== "off") {
    commands.push({ type: "turn_off" });
  }
  return commands;
}

export function isKitchenAcControllable(actualModeState: string): boolean {
  return actualModeState !== "unavailable" && actualModeState !== "unknown";
}

/** Cancel a pending min-cycle timer when demand no longer matches the deferred action. */
export function shouldCancelSupersededDefer(
  deferred: DeferredAction,
  desiredMode: PhysicalHvacMode,
  actualMode: PhysicalHvacMode,
): boolean {
  if (deferred === "none") return false;
  if (
    deferred === "stop" &&
    (desiredMode === "heat" ||
      desiredMode === "cool" ||
      desiredMode === "dry" ||
      desiredMode === "fan" ||
      desiredMode === "fan_only")
  ) {
    return true;
  }
  if (deferred === "start" && desiredMode === "off") return true;
  if (
    deferred === "start" &&
    (actualMode === "heat" ||
      actualMode === "cool" ||
      actualMode === "fan" ||
      actualMode === "fan_only")
  ) {
    return true;
  }
  return false;
}

/** Mirrors YAML blocks that clear a completed or obsolete deferred action before planning. */
export function shouldClearAchievedDefer(
  deferred: DeferredAction,
  desiredMode: PhysicalHvacMode,
  actualMode: PhysicalHvacMode,
): boolean {
  if (deferred === "none") return false;
  if (
    deferred === "start" &&
    (desiredMode === "heat" || desiredMode === "cool") &&
    (actualMode === "heat" || actualMode === "cool")
  ) {
    return true;
  }
  if (deferred === "stop" && desiredMode === "off" && actualMode === "off") {
    return true;
  }
  if (desiredMode === "dry" && actualMode === "dry") {
    return true;
  }
  if (
    deferred === "start" &&
    (desiredMode === "fan" || desiredMode === "fan_only") &&
    (actualMode === "fan" || actualMode === "fan_only")
  ) {
    return true;
  }
  return false;
}

export function fanRetryStillRelevant(
  input: ActuatorInputs,
  requestedFanAtRetryStart: string,
): boolean {
  const intent = computePhysicalIntent(input);
  return (
    intent.desiredFan !== "" &&
    intent.desiredFan.toLowerCase() === requestedFanAtRetryStart.toLowerCase()
  );
}

/** Simulates restart-style actuator: only the latest intent run may mutate state. */
export class ActuatorSimulator {
  intent = 0;
  deferredAction: DeferredAction = "none";
  deferredFireEpoch: number | null = null;
  physical: ActuatorInputs;

  constructor(initial: Omit<ActuatorInputs, "nowEpoch">) {
    this.physical = { ...initial, nowEpoch: 0 };
  }

  bumpIntent(nowEpoch: number): number {
    this.intent = (this.intent + 1) % 1_000_000;
    this.physical.nowEpoch = nowEpoch;
    return this.intent;
  }

  scheduleDeferred(action: DeferredAction, holdSeconds: number, nowEpoch: number) {
    this.deferredAction = action;
    this.deferredFireEpoch = nowEpoch + holdSeconds;
  }

  clearDeferred() {
    this.deferredAction = "none";
    this.deferredFireEpoch = null;
  }

  runIntent(runIntent: number): ActuatorCommand[] {
    return planActuatorCommands(this.physical, {
      runIntent,
      currentIntent: this.intent,
    });
  }

  /** Pre-plan reconciliation matching script.kitchen_actuator_apply (supersede + achieved defer). */
  applyScriptRun(runIntent: number): ActuatorCommand[] {
    if (runIntent !== this.intent) {
      return [{ type: "noop" }];
    }
    if (!isKitchenAcControllable(this.physical.actualMode)) {
      return [{ type: "noop" }];
    }

    const intent = computePhysicalIntent(this.physical);

    if (
      shouldCancelSupersededDefer(
        this.deferredAction,
        intent.desiredMode,
        this.physical.actualMode,
      )
    ) {
      this.clearDeferred();
    } else if (
      shouldClearAchievedDefer(
        this.deferredAction,
        intent.desiredMode,
        this.physical.actualMode,
      )
    ) {
      this.clearDeferred();
    }

    const commands = this.runIntent(runIntent);
    this.applyCommands(commands, runIntent);
    return commands;
  }

  applyCommands(commands: ActuatorCommand[], runIntent: number): boolean {
    if (runIntent !== this.intent) return false;
    for (const cmd of commands) {
      if (runIntent !== this.intent) return false;
      switch (cmd.type) {
        case "defer":
          this.scheduleDeferred(cmd.action, cmd.holdSeconds, this.physical.nowEpoch);
          return true;
        case "set_hvac_mode":
          if (this.physical.actualMode === "off" && cmd.mode !== "dry") {
            this.physical.lastPowerOnEpoch = this.physical.nowEpoch;
          }
          this.physical.actualMode = cmd.mode;
          break;
        case "set_temperature":
          this.physical.actualTarget = cmd.temperature;
          break;
        case "set_fan_mode":
          this.physical.actualFan = cmd.fanMode;
          break;
        case "turn_off":
          this.physical.actualMode = "off";
          this.physical.lastPowerOffEpoch = this.physical.nowEpoch;
          break;
        case "noop":
          break;
      }
    }
    return true;
  }

  tickDeferred(nowEpoch: number): void {
    this.physical.nowEpoch = nowEpoch;
    if (
      this.deferredAction === "none" ||
      this.deferredFireEpoch === null ||
      nowEpoch < this.deferredFireEpoch
    ) {
      return;
    }
    const run = this.bumpIntent(nowEpoch);
    this.applyScriptRun(run);
  }
}

export function effectiveFanDisplay(
  actualMode: PhysicalHvacMode,
  actualFan: string,
  requestedFan: string,
  fanModes: string[] = [],
): {
  reported: string;
  requested: string;
  confirmed: boolean;
  confirmation: FanConfirmation;
} {
  const reported = actualMode === "off" ? "off" : actualFan || "unknown";
  const desired = mapSelectedFanToSensibo(requestedFan, fanModes);
  const evaluation = evaluateFanConfirmation(requestedFan, actualFan, desired);
  const confirmed = evaluation.status === "exact";
  return {
    reported,
    requested: requestedFan,
    confirmed,
    confirmation: evaluation.status,
  };
}
