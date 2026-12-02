import { describe, expect, it } from "vitest";
import { resolveCardConfig } from "../src/config";
import { buildCardViewState } from "../src/state";
import "../src/two-state-thermostat";
import { TwoStageThermostatCard } from "../src/two-state-thermostat";
import type { HassEntity, HomeAssistant, RawCardConfig } from "../src/types";

function makeClimate(overrides: Partial<HassEntity> = {}): HassEntity {
  return {
    entity_id: "climate.kitchen_auto_climate",
    state: "off",
    attributes: {
      current_temperature: 22,
      target_temp_low: 20,
      target_temp_high: 24,
      min_temp: 16,
      max_temp: 30,
      target_temp_step: 0.5,
      hvac_mode: "off",
      friendly_name: "Kitchen",
    },
    ...overrides,
  };
}

function makeHass(entities: Record<string, HassEntity> = {}): HomeAssistant {
  return {
    states: {
      "climate.kitchen_auto_climate": makeClimate(),
      "sensor.kitchen_operating_state": {
        entity_id: "sensor.kitchen_operating_state",
        state: "off",
        attributes: {},
      },
      "script.kitchen_climate_shutoff_confirm": {
        entity_id: "script.kitchen_climate_shutoff_confirm",
        state: "off",
        attributes: {},
      },
      "script.kitchen_climate_shutoff_cancel": {
        entity_id: "script.kitchen_climate_shutoff_cancel",
        state: "off",
        attributes: {},
      },
      "input_datetime.kitchen_climate_shutoff_expires": {
        entity_id: "input_datetime.kitchen_climate_shutoff_expires",
        state: "1970-01-01 00:00:00",
        attributes: {},
      },
      ...entities,
    },
    callService: async () => undefined,
  };
}

const baseConfig: RawCardConfig = {
  type: "custom:two-state-thermostat",
  entity: "climate.kitchen_auto_climate",
  operating_state_entity: "sensor.kitchen_operating_state",
  dry_entity: "switch.kitchen_dry_mode",
  humidity_entity: "sensor.kitchen_humidity",
};

describe("shutoff timer card UI", () => {
  it("shows timer control while dry mode is active", async () => {
    const hass = makeHass({
      "climate.kitchen_auto_climate": makeClimate({
        state: "dry",
        attributes: {
          ...makeClimate().attributes,
          hvac_mode: "dry",
        },
      }),
      "switch.kitchen_dry_mode": {
        entity_id: "switch.kitchen_dry_mode",
        state: "on",
        attributes: {},
      },
      "sensor.kitchen_humidity": {
        entity_id: "sensor.kitchen_humidity",
        state: "70",
        attributes: { unit_of_measurement: "%" },
      },
      "sensor.kitchen_operating_state": {
        entity_id: "sensor.kitchen_operating_state",
        state: "dry",
        attributes: {},
      },
    });

    const view = buildCardViewState(hass, baseConfig);
    expect(view.errors).toEqual([]);
    expect(view.shutoff.available).toBe(true);

    const card = document.createElement(
      "two-state-thermostat",
    ) as TwoStageThermostatCard;
    document.body.appendChild(card);
    card.setConfig(baseConfig);
    card.hass = hass;
    await card.updateComplete;

    const timer = card.shadowRoot?.querySelector("timer-button");
    expect(timer).not.toBeNull();
    card.remove();
  });

  it("hides timer control when virtual climate is off", async () => {
    const hass = makeHass();
    const card = document.createElement(
      "two-state-thermostat",
    ) as TwoStageThermostatCard;
    document.body.appendChild(card);
    card.setConfig(baseConfig);
    card.hass = hass;
    await card.updateComplete;
    expect(card.shadowRoot?.querySelector("timer-button")).toBeNull();
    const resolved = resolveCardConfig(hass, baseConfig);
    expect(resolved.shutoff_confirm_script_entity).toBe(
      "script.kitchen_climate_shutoff_confirm",
    );
    card.remove();
  });
});
