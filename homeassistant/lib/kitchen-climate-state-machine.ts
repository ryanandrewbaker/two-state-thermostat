/**
 * Mirrors the Kitchen Auto Climate controller logic in
 * homeassistant/packages/kitchen_auto_climate.yaml (state controller).
 * Keep in sync when changing temperature bands or demand handling.
 */

export type ControllerState = "off" | "boost" | "maintain" | "idle";
export type Direction = "heat" | "cool";

export interface StateMachineInput {
  climateOn: boolean;
  /** Virtual thermostat `fan_only` — physical fan circulation, not heat/cool bands. */
  virtualFanOnly: boolean;
  temperature: number | null;
  baseLow: number;
  baseHigh: number;
  manualBoost: boolean;
  heatDemandActive: boolean;
  coolDemandActive: boolean;
  fanAutomatic: boolean;
  currentState: ControllerState;
  currentDirection: Direction;
}

export interface StateMachineOutput {
  desiredDirection: Direction;
  desiredState: ControllerState;
  desiredFanStage: "off" | "high" | "medium" | "low";
  applyAutomaticFanStage: boolean;
}

function midpoint(low: number, high: number): number {
  return low + (high - low) / 2;
}

export function computeKitchenClimateController(
  input: StateMachineInput,
): StateMachineOutput {
  if (input.virtualFanOnly && input.climateOn) {
    const direction =
      input.currentDirection === "heat" || input.currentDirection === "cool"
        ? input.currentDirection
        : "heat";
    return {
      desiredDirection: direction,
      desiredState: "idle",
      desiredFanStage: "off",
      applyAutomaticFanStage: false,
    };
  }

  const t = input.temperature;
  const baseLow = input.baseLow;
  const baseHigh = input.baseHigh;
  const manualBoost = input.manualBoost;
  const currentState = input.currentState;
  const currentDirection = input.currentDirection;

  let desiredDirection: Direction;
  if (input.heatDemandActive) {
    desiredDirection = "heat";
  } else if (input.coolDemandActive) {
    desiredDirection = "cool";
  } else if (currentDirection === "heat" || currentDirection === "cool") {
    desiredDirection = currentDirection;
  } else if (t !== null && t <= midpoint(baseLow, baseHigh)) {
    desiredDirection = "heat";
  } else {
    desiredDirection = "cool";
  }

  const low = manualBoost && desiredDirection === "heat" ? baseLow + 1.0 : baseLow;
  const high = manualBoost && desiredDirection === "cool" ? baseHigh - 1.0 : baseHigh;

  let desiredState: ControllerState;
  if (!input.climateOn || t === null) {
    desiredState = "off";
  } else if (input.heatDemandActive || input.coolDemandActive) {
    desiredState = "boost";
  } else if (desiredDirection === "heat") {
    if (currentState === "idle") {
      desiredState = t <= low ? "maintain" : "idle";
    } else if (t >= low + 1.5) {
      desiredState = "idle";
    } else if (t <= low - 1.0) {
      desiredState = "boost";
    } else {
      desiredState = "maintain";
    }
  } else {
    if (currentState === "idle") {
      desiredState = t >= high ? "maintain" : "idle";
    } else if (t <= high - 1.5) {
      desiredState = "idle";
    } else if (t >= high + 1.0) {
      desiredState = "boost";
    } else {
      desiredState = "maintain";
    }
  }

  let desiredFanStage: "off" | "high" | "medium" | "low" = "off";
  if (manualBoost && (desiredState === "boost" || desiredState === "maintain")) {
    desiredFanStage = "high";
  } else if (desiredState === "boost") {
    desiredFanStage = "high";
  } else if (desiredState === "maintain" && desiredDirection === "heat") {
    desiredFanStage = t !== null && t >= low + 1.0 ? "low" : "medium";
  } else if (desiredState === "maintain" && desiredDirection === "cool") {
    desiredFanStage = t !== null && t <= high - 1.0 ? "low" : "medium";
  }

  const applyAutomaticFanStage =
    input.fanAutomatic || (manualBoost && desiredFanStage === "high");

  return {
    desiredDirection,
    desiredState,
    desiredFanStage,
    applyAutomaticFanStage,
  };
}

export function mapSelectedFanToSensibo(
  selectedFan: string,
  availableModes: string[],
): string {
  const prefs: Record<string, string[]> = {
    high: ["high", "auto", "medium", "low", "quiet"],
    medium: ["medium", "auto", "high", "low", "quiet"],
    low: ["low", "quiet", "medium", "auto", "high"],
    quiet: ["quiet", "low", "medium", "auto", "high"],
    auto: ["auto", "high", "medium", "low", "quiet"],
  };
  const candidates = prefs[selectedFan.toLowerCase()] ?? prefs.high;
  const normalized = availableModes.map((m) => m.toLowerCase());
  for (const candidate of candidates) {
    const index = normalized.indexOf(candidate);
    if (index !== -1) {
      return availableModes[index];
    }
  }
  return "";
}

export function secondsSincePowerTransition(
  nowEpochSec: number,
  lastTransitionIso: string | null,
): number | null {
  if (!lastTransitionIso) return null;
  const parsed = Date.parse(lastTransitionIso.replace(" ", "T"));
  if (!Number.isFinite(parsed)) return null;
  return nowEpochSec - parsed / 1000;
}

export function shouldDeferPhysicalShutdown(
  secondsSincePowerOn: number | null,
  minCycleSeconds: number,
): boolean {
  if (secondsSincePowerOn === null) return false;
  return secondsSincePowerOn >= 0 && secondsSincePowerOn < minCycleSeconds;
}
