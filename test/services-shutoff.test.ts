import { describe, expect, it } from "vitest";
import { buildShutoffCancelCall, buildShutoffConfirmCall } from "../src/services";
import type { ResolvedCardConfig } from "../src/types";

const config = {
  type: "custom:two-state-thermostat",
  entity: "climate.kitchen_auto_climate",
  climate_entity: "climate.kitchen_auto_climate",
  shutoff_confirm_script_entity: "script.kitchen_climate_shutoff_confirm",
  shutoff_cancel_script_entity: "script.kitchen_climate_shutoff_cancel",
  power_on_mode: "heat_cool",
  target_step: 0.5,
  minimum_target_separation: 2,
  show_countdown: true,
  show_recommended_fan: true,
  show_effective_targets: true,
  usesHvacActionFallback: false,
} satisfies ResolvedCardConfig;

describe("shutoff timer services", () => {
  it("builds confirm call with snapped duration in variables only", () => {
    expect(buildShutoffConfirmCall(config, 30)).toEqual({
      domain: "script",
      service: "turn_on",
      data: {
        entity_id: "script.kitchen_climate_shutoff_confirm",
        variables: { duration_minutes: 30 },
      },
    });
    expect(buildShutoffConfirmCall(config, 32).data.variables).toEqual({
      duration_minutes: 30,
    });
  });

  it("builds cancel call", () => {
    expect(buildShutoffCancelCall(config)).toEqual({
      domain: "script",
      service: "turn_on",
      data: { entity_id: "script.kitchen_climate_shutoff_cancel" },
    });
  });
});
