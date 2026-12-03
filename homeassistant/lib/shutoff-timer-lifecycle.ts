/**
 * Pure helpers for kitchen/family_room shutoff timer YAML (expiry guards).
 * Keep in sync with script.kitchen_climate_shutoff_* sequences.
 */

export const SHUTOFF_EXPIRY_INACTIVE = "1970-01-01 00:00:00";

const INACTIVE_MARKERS = new Set([
  "",
  "unknown",
  "unavailable",
  SHUTOFF_EXPIRY_INACTIVE,
]);

export function parseExpiryEpochSeconds(
  expiresRaw: string | null | undefined,
  parseMs: (raw: string) => number | null,
): number {
  if (!expiresRaw || INACTIVE_MARKERS.has(expiresRaw.trim())) return 0;
  const ms = parseMs(expiresRaw);
  if (ms === null) return 0;
  return Math.floor(ms / 1000);
}

/** Expiry is stored and authoritative; shutdown only when expiry is in the past. */
export function shouldExecuteShutoffExpiry(
  expiresEpochSec: number,
  nowEpochSec: number,
  skewSec = 120,
): boolean {
  if (expiresEpochSec <= 0) return false;
  return expiresEpochSec <= nowEpochSec + skewSec;
}

/** Ignore stale timer.finished when a replacement left expiry in the future. */
export function isStaleShutoffTimerFinished(
  expiresEpochSec: number,
  nowEpochSec: number,
  skewSec = 5,
): boolean {
  if (expiresEpochSec <= 0) return true;
  return expiresEpochSec > nowEpochSec + skewSec;
}

export function shouldArmShutoffConfirm(
  virtualClimateHvac: string,
  durationMinutes: number,
  dryActive = false,
): boolean {
  if (durationMinutes < 5 || durationMinutes > 480) return false;
  if (dryActive) return true;
  if (
    virtualClimateHvac === "off" ||
    virtualClimateHvac === "unknown" ||
    virtualClimateHvac === "unavailable"
  ) {
    return false;
  }
  return true;
}

export function reconcileStartupAction(
  expiresEpochSec: number,
  nowEpochSec: number,
): "execute" | "reschedule" | "noop" {
  if (expiresEpochSec <= 0) return "noop";
  if (expiresEpochSec <= nowEpochSec) return "execute";
  return "reschedule";
}