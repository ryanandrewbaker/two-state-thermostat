import { ARC_END_ANGLE, ARC_START_ANGLE, ARC_SWEEP } from "./constants";
import type { HassEntity } from "./types";

/** Minimum shutoff duration (5 minutes). */
export const SHUTOFF_MIN_MS = 5 * 60 * 1000;
/** Maximum shutoff duration (8 hours). */
export const SHUTOFF_MAX_MS = 8 * 60 * 60 * 1000;
export const SHUTOFF_STEP_MS = 5 * 60 * 1000;
export const SHUTOFF_MAX_MINUTES = SHUTOFF_MAX_MS / 60_000;
export const SHUTOFF_MIN_MINUTES = SHUTOFF_MIN_MS / 60_000;

const INACTIVE_EXPIRY_MARKERS = new Set([
  "",
  "unknown",
  "unavailable",
  "1970-01-01 00:00:00",
]);

export function snapShutoffMinutes(minutes: number): number {
  const clamped = Math.max(0, Math.min(SHUTOFF_MAX_MINUTES, minutes));
  if (clamped < SHUTOFF_MIN_MINUTES) return 0;
  const snapped = Math.round(clamped / 5) * 5;
  return Math.max(SHUTOFF_MIN_MINUTES, Math.min(SHUTOFF_MAX_MINUTES, snapped));
}

export function minutesFromDurationMs(ms: number): number {
  return snapShutoffMinutes(Math.round(ms / 60_000));
}

export function durationMsFromMinutes(minutes: number): number {
  return snapShutoffMinutes(minutes) * 60_000;
}

export function angleForShutoffMinutes(minutes: number): number {
  const snapped = snapShutoffMinutes(minutes);
  const ratio = snapped / SHUTOFF_MAX_MINUTES;
  return ARC_START_ANGLE + ratio * ARC_SWEEP;
}

export function shutoffMinutesFromAngle(angleDeg: number): number {
  const clamped = Math.max(ARC_START_ANGLE, Math.min(ARC_END_ANGLE, angleDeg));
  const ratio = (clamped - ARC_START_ANGLE) / ARC_SWEEP;
  const rawMinutes = ratio * SHUTOFF_MAX_MINUTES;
  return snapShutoffMinutes(rawMinutes);
}

export function formatShutoffDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${m.toString().padStart(2, "0")}`;
}

export function parseShutoffExpiryMs(raw: string | undefined | null): number | null {
  if (!raw || INACTIVE_EXPIRY_MARKERS.has(raw.trim())) return null;
  const parsed = Date.parse(raw.replace(" ", "T"));
  return Number.isFinite(parsed) ? parsed : null;
}

export function remainingMsFromExpiry(expiryMs: number, nowMs = Date.now()): number {
  return Math.max(0, expiryMs - nowMs);
}

export function formatShutoffCountdown(
  expiryMs: number,
  nowMs = Date.now(),
): string | null {
  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) return null;
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** Compact H:MM remaining for inline card display (no seconds). */
export function formatShutoffCountdownHoursMinutes(
  expiryMs: number,
  nowMs = Date.now(),
): string | null {
  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) return null;
  const hours = Math.floor(diffMs / 3_600_000);
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
  return `${hours}:${minutes.toString().padStart(2, "0")}`;
}

export function expiryFromEntity(entity: HassEntity | undefined): number | null {
  if (!entity) return null;
  return parseShutoffExpiryMs(entity.state);
}

function parseHaDurationToMs(raw: string): number | null {
  const parts = raw
    .trim()
    .split(":")
    .map((part) => Number(part));
  if (parts.some((part) => !Number.isFinite(part))) return null;
  if (parts.length === 3) {
    const [hours, minutes, seconds] = parts;
    return (hours * 3600 + minutes * 60 + seconds) * 1000;
  }
  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    return (minutes * 60 + seconds) * 1000;
  }
  return null;
}

/** Derive wall-clock expiry from an active HA `timer.*` shutoff helper. */
export function expiryFromShutoffTimerEntity(
  entity: HassEntity | undefined,
  nowMs = Date.now(),
): number | null {
  if (!entity || entity.state !== "active") return null;
  const finishesAt = entity.attributes?.finishes_at;
  if (typeof finishesAt === "string" && finishesAt.trim()) {
    const parsed = Date.parse(finishesAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  const remaining = entity.attributes?.remaining;
  if (typeof remaining === "string" && remaining.includes(":")) {
    const remainMs = parseHaDurationToMs(remaining);
    if (remainMs !== null) return nowMs + remainMs;
  }
  return null;
}

export function roundRemainingToSelectableMinutes(remainingMs: number): number {
  return minutesFromDurationMs(remainingMs);
}

/** Virtual climate is running; shutoff timer is not tied to a single HVAC mode. */
export function isVirtualClimateActiveForShutoff(input: {
  climateOn: boolean;
  dryActive: boolean;
  operatingState: string;
}): boolean {
  return input.climateOn || input.dryActive || input.operatingState === "fan";
}
