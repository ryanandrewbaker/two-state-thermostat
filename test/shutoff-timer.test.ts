import { describe, expect, it } from "vitest";
import {
  SHUTOFF_MAX_MINUTES,
  angleForShutoffMinutes,
  formatShutoffCountdown,
  expiryFromShutoffTimerEntity,
  formatShutoffCountdownHoursMinutes,
  formatShutoffDuration,
  parseShutoffExpiryMs,
  shutoffMinutesFromAngle,
  snapShutoffMinutes,
} from "../src/shutoff-timer";
import { getShutoffTimerState, resolveShutoffExpiryMs } from "../src/state";
import type { HomeAssistant, ResolvedCardConfig } from "../src/types";

describe("shutoff timer math", () => {
  it("snaps to five minute steps within range", () => {
    expect(snapShutoffMinutes(0)).toBe(0);
    expect(snapShutoffMinutes(7)).toBe(5);
    expect(snapShutoffMinutes(122)).toBe(120);
    expect(snapShutoffMinutes(999)).toBe(SHUTOFF_MAX_MINUTES);
  });

  it("maps angle and minutes consistently", () => {
    const minutes = 120;
    const angle = angleForShutoffMinutes(minutes);
    expect(shutoffMinutesFromAngle(angle)).toBe(minutes);
  });

  it("formats duration and countdown", () => {
    expect(formatShutoffDuration(125)).toBe("2:05");
    const now = Date.now();
    const future = now + 125 * 60 * 1000;
    expect(formatShutoffCountdown(future, now)).toBe("2:05:00");
    expect(formatShutoffCountdownHoursMinutes(future, now)).toBe("2:05");
    expect(formatShutoffCountdownHoursMinutes(now + 90_000, now)).toBe("0:01");
  });

  it("parses inactive expiry sentinels", () => {
    expect(parseShutoffExpiryMs("1970-01-01 00:00:00")).toBeNull();
    expect(parseShutoffExpiryMs("")).toBeNull();
  });
});

describe("getShutoffTimerState", () => {
  const config = {
    type: "custom:two-state-thermostat",
    entity: "climate.kitchen_auto_climate",
    climate_entity: "climate.kitchen_auto_climate",
    shutoff_confirm_script_entity: "script.kitchen_climate_shutoff_confirm",
    shutoff_cancel_script_entity: "script.kitchen_climate_shutoff_cancel",
    shutoff_expires_entity: "input_datetime.kitchen_climate_shutoff_expires",
    power_on_mode: "heat_cool",
    target_step: 0.5,
    minimum_target_separation: 2,
    show_countdown: true,
    show_recommended_fan: true,
    show_effective_targets: true,
    usesHvacActionFallback: false,
  } satisfies ResolvedCardConfig;

  it("is inactive when expiry is in the past", () => {
    const hass: HomeAssistant = {
      states: {
        "input_datetime.kitchen_climate_shutoff_expires": {
          entity_id: "input_datetime.kitchen_climate_shutoff_expires",
          state: "2020-01-01 12:00:00",
          attributes: {},
        },
      },
      callService: async () => undefined,
    };
    const shutoff = getShutoffTimerState(hass, config);
    expect(shutoff.active).toBe(false);
    expect(shutoff.remainingLabel).toBeNull();
  });

  it("falls back to active shutoff timer entity when expiry helpers are idle", () => {
    const now = Date.now();
    const finishesAt = new Date(now + 45 * 60 * 1000).toISOString();
    const hass: HomeAssistant = {
      states: {
        "script.kitchen_climate_shutoff_confirm": {
          entity_id: "script.kitchen_climate_shutoff_confirm",
          state: "off",
          attributes: {},
        },
        "input_datetime.kitchen_climate_shutoff_expires": {
          entity_id: "input_datetime.kitchen_climate_shutoff_expires",
          state: "1970-01-01 00:00:00",
          attributes: {},
        },
        "timer.kitchen_climate_shutoff": {
          entity_id: "timer.kitchen_climate_shutoff",
          state: "active",
          attributes: { finishes_at: finishesAt },
        },
      },
      callService: async () => undefined,
    };
    const withTimer = {
      ...config,
      shutoff_timer_entity: "timer.kitchen_climate_shutoff",
    };
    const shutoff = getShutoffTimerState(hass, withTimer);
    expect(shutoff.active).toBe(true);
    expect(shutoff.expiresAtMs).toBe(Date.parse(finishesAt));
    expect(
      expiryFromShutoffTimerEntity(hass.states["timer.kitchen_climate_shutoff"]),
    ).toBe(Date.parse(finishesAt));
  });

  it("prefers authoritative epoch entity over input_datetime state", () => {
    const hass: HomeAssistant = {
      states: {
        "input_number.kitchen_climate_shutoff_expires_epoch": {
          entity_id: "input_number.kitchen_climate_shutoff_expires_epoch",
          state: "4100000000",
          attributes: {},
        },
        "input_datetime.kitchen_climate_shutoff_expires": {
          entity_id: "input_datetime.kitchen_climate_shutoff_expires",
          state: "1970-01-01 00:00:00",
          attributes: {},
        },
      },
      callService: async () => undefined,
    };
    const withEpoch = {
      ...config,
      shutoff_expires_epoch_entity:
        "input_number.kitchen_climate_shutoff_expires_epoch",
    };
    expect(resolveShutoffExpiryMs(hass, withEpoch)).toBe(4100000000000);
  });

  it("is active with countdown when expiry is in the future", () => {
    const when = new Date(Date.now() + 90_000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const expires = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}:${pad(when.getSeconds())}`;
    const hass: HomeAssistant = {
      states: {
        "script.kitchen_climate_shutoff_confirm": {
          entity_id: "script.kitchen_climate_shutoff_confirm",
          state: "off",
          attributes: {},
        },
        "input_datetime.kitchen_climate_shutoff_expires": {
          entity_id: "input_datetime.kitchen_climate_shutoff_expires",
          state: expires,
          attributes: {},
        },
      },
      callService: async () => undefined,
    };
    const shutoff = getShutoffTimerState(hass, config);
    expect(shutoff.backendReady).toBe(true);
    expect(shutoff.active).toBe(true);
    expect(shutoff.remainingLabel).not.toBeNull();
  });
});
