/**
 * Mirrors Jinja in script.kitchen_actuator_apply (kitchen_auto_climate.yaml).
 * Keep in sync when changing convergence or fan-command templates.
 */

import { mapSelectedFanToSensibo } from "./kitchen-climate-state-machine";

export type FanConfirmation = "none" | "exact" | "fallback" | "unconfirmed";

export interface FanEvaluation {
  status: FanConfirmation;
  /** Actuator may stop without issuing fan command. */
  converged: boolean;
  /** Actuator should call climate.set_fan_mode (at most once per run). */
  shouldCommand: boolean;
}

export interface ConvergenceInput {
  desiredMode: string;
  actualMode: string;
  desiredTarget: number;
  actualTarget: number;
  desiredFan: string;
  actualFan: string;
  selectedFan: string;
  fanModes: string[];
}

/** Same rules as YAML `physical_converged` and fan-command `if` branches. */
export function evaluateFanConfirmation(
  selectedFan: string,
  actualFan: string,
  desiredMapped: string,
): FanEvaluation {
  if (!desiredMapped) {
    return { status: "none", converged: true, shouldCommand: false };
  }
  if (!actualFan) {
    return { status: "unconfirmed", converged: false, shouldCommand: true };
  }

  const af = actualFan.toLowerCase();
  const df = desiredMapped.toLowerCase();
  const sf = selectedFan.toLowerCase();

  if (af === df || af === sf) {
    return { status: "exact", converged: true, shouldCommand: false };
  }

  if (sf === "auto") {
    const autoAcceptable = ["auto", "high", "medium", "low", "quiet"];
    if (autoAcceptable.includes(af)) {
      return { status: "fallback", converged: true, shouldCommand: false };
    }
  }

  return { status: "unconfirmed", converged: false, shouldCommand: true };
}

export function modeMatchesForConvergence(
  desiredMode: string,
  actualMode: string,
): boolean {
  if (desiredMode === "off") return actualMode === "off";
  if (desiredMode === "fan" || desiredMode === "fan_only") {
    const am = actualMode.toLowerCase();
    return am === "fan" || am === "fan_only";
  }
  return actualMode === desiredMode;
}

export function evaluatePhysicalConverged(input: ConvergenceInput): boolean {
  if (!modeMatchesForConvergence(input.desiredMode, input.actualMode)) {
    return false;
  }

  const tempOk =
    input.desiredTarget === -999 ||
    Math.abs(input.actualTarget - input.desiredTarget) <= 0.1;

  const desiredMapped =
    input.desiredFan ||
    mapSelectedFanToSensibo(input.selectedFan, input.fanModes);

  const fan = evaluateFanConfirmation(
    input.selectedFan,
    input.actualFan,
    desiredMapped,
  );

  return tempOk && fan.converged;
}

/** HA template: string "false" is truthy — booleans must be real, not text. */
export function haTemplateBooleanPitfall(stringFalse: string): boolean {
  return Boolean(stringFalse);
}
