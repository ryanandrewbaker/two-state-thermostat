import { describe, expect, it } from "vitest";
import {
  isStaleShutoffTimerFinished,
  parseExpiryEpochSeconds,
  reconcileStartupAction,
  shouldArmShutoffConfirm,
  shouldExecuteShutoffExpiry,
} from "../homeassistant/lib/shutoff-timer-lifecycle";
import { isVirtualClimateActiveForShutoff } from "../src/shutoff-timer";

describe("shutoff timer lifecycle (HA parity)", () => {
  const parseMs = (raw: string) => {
    const ms = Date.parse(raw.replace(" ", "T"));
    return Number.isFinite(ms) ? ms : null;
  };

  it("treats inactive expiry sentinel as disarmed", () => {
    expect(parseExpiryEpochSeconds("1970-01-01 00:00:00", parseMs)).toBe(0);
    expect(shouldExecuteShutoffExpiry(0, 1_700_000_000)).toBe(false);
  });

  it("executes only when authoritative expiry is due", () => {
    expect(shouldExecuteShutoffExpiry(100, 100)).toBe(true);
    expect(shouldExecuteShutoffExpiry(100, 104)).toBe(true);
    expect(shouldExecuteShutoffExpiry(100, 94)).toBe(true);
    expect(shouldExecuteShutoffExpiry(100, 94, 5)).toBe(false);
  });

  it("ignores stale timer.finished after replacement or cancel", () => {
    expect(isStaleShutoffTimerFinished(0, 100)).toBe(true);
    expect(isStaleShutoffTimerFinished(200, 100)).toBe(true);
    expect(isStaleShutoffTimerFinished(100, 100)).toBe(false);
  });

  it("blocks confirm when virtual climate is off unless dry is active", () => {
    expect(shouldArmShutoffConfirm("off", 30)).toBe(false);
    expect(shouldArmShutoffConfirm("off", 30, true)).toBe(true);
    expect(shouldArmShutoffConfirm("heat_cool", 30)).toBe(true);
    expect(shouldArmShutoffConfirm("fan_only", 30)).toBe(true);
    expect(shouldArmShutoffConfirm("heat_cool", 4)).toBe(false);
  });

  it("reconciles startup into execute, reschedule, or noop", () => {
    expect(reconcileStartupAction(0, 100)).toBe("noop");
    expect(reconcileStartupAction(50, 100)).toBe("execute");
    expect(reconcileStartupAction(150, 100)).toBe("reschedule");
  });
});

describe("shutoff timer visibility", () => {
  it("stays available in dry and fan modes", () => {
    expect(
      isVirtualClimateActiveForShutoff({
        climateOn: false,
        dryActive: true,
        operatingState: "dry",
      }),
    ).toBe(true);
    expect(
      isVirtualClimateActiveForShutoff({
        climateOn: true,
        dryActive: false,
        operatingState: "fan",
      }),
    ).toBe(true);
    expect(
      isVirtualClimateActiveForShutoff({
        climateOn: false,
        dryActive: false,
        operatingState: "off",
      }),
    ).toBe(false);
  });
});
