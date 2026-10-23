import { describe, expect, it } from "vitest";
import {
  computeKitchenClimateController,
  mapSelectedFanToSensibo,
  secondsSincePowerTransition,
  shouldDeferPhysicalShutdown,
} from "../homeassistant/lib/kitchen-climate-state-machine";

const base = {
  climateOn: true,
  virtualFanOnly: false,
  baseLow: 21,
  baseHigh: 24,
  manualBoost: false,
  heatDemandActive: false,
  coolDemandActive: false,
  fanAutomatic: true,
  currentDirection: "heat" as const,
};

describe("computeKitchenClimateController", () => {
  it("holds controller idle during virtual fan_only (no heat/cool bands)", () => {
    const result = computeKitchenClimateController({
      ...base,
      virtualFanOnly: true,
      temperature: 22,
      currentState: "maintain",
      heatDemandActive: false,
    });
    expect(result.desiredState).toBe("idle");
    expect(result.applyAutomaticFanStage).toBe(false);
  });

  it("does not force idle when automatic fan control is disabled", () => {
    const result = computeKitchenClimateController({
      ...base,
      temperature: 22,
      fanAutomatic: false,
      currentState: "maintain",
    });
    expect(result.desiredState).toBe("maintain");
    expect(result.applyAutomaticFanStage).toBe(false);
  });

  it("uses debounced demand path only via heatDemandActive flag", () => {
    const result = computeKitchenClimateController({
      ...base,
      temperature: 22,
      heatDemandActive: true,
      currentState: "maintain",
    });
    expect(result.desiredState).toBe("boost");
  });

  it("heating idle hysteresis: enter idle above low+1.5, resume maintain at or below low", () => {
    let state = computeKitchenClimateController({
      ...base,
      temperature: 22.6,
      currentState: "maintain",
    });
    expect(state.desiredState).toBe("idle");

    state = computeKitchenClimateController({
      ...base,
      temperature: 22.6,
      currentState: "idle",
    });
    expect(state.desiredState).toBe("idle");

    state = computeKitchenClimateController({
      ...base,
      temperature: 21,
      currentState: "idle",
    });
    expect(state.desiredState).toBe("maintain");
  });

  it("repeated identical temperature in maintain does not change state", () => {
    const a = computeKitchenClimateController({
      ...base,
      temperature: 21.5,
      currentState: "maintain",
    });
    const b = computeKitchenClimateController({
      ...base,
      temperature: 21.5,
      currentState: a.desiredState,
    });
    expect(b.desiredState).toBe("maintain");
  });

  it("fast boost to maintain to idle transitions follow bands", () => {
    const boost = computeKitchenClimateController({
      ...base,
      temperature: 19.5,
      currentState: "maintain",
    });
    expect(boost.desiredState).toBe("boost");

    const maintain = computeKitchenClimateController({
      ...base,
      temperature: 21.2,
      currentState: "boost",
    });
    expect(maintain.desiredState).toBe("maintain");

    const idle = computeKitchenClimateController({
      ...base,
      temperature: 22.6,
      currentState: "maintain",
    });
    expect(idle.desiredState).toBe("idle");
  });

  it("manual boost forces high fan stage even when automatic fan is off", () => {
    const result = computeKitchenClimateController({
      ...base,
      temperature: 21.5,
      manualBoost: true,
      fanAutomatic: false,
      currentState: "maintain",
    });
    expect(result.desiredFanStage).toBe("high");
    expect(result.applyAutomaticFanStage).toBe(true);
  });

  it("cooling mirror: idle below high-1.5, boost above high+1.0", () => {
    const result = computeKitchenClimateController({
      ...base,
      temperature: 25.5,
      currentState: "maintain",
      currentDirection: "cool",
      coolDemandActive: false,
      heatDemandActive: false,
    });
    expect(result.desiredDirection).toBe("cool");
    expect(result.desiredState).toBe("boost");
  });
});

describe("mapSelectedFanToSensibo", () => {
  it("maps quiet to available Sensibo mode", () => {
    expect(mapSelectedFanToSensibo("quiet", ["auto", "low", "medium", "high"])).toBe(
      "low",
    );
  });

  it("returns empty when no compatible mode exists", () => {
    expect(mapSelectedFanToSensibo("high", [])).toBe("");
  });

  it("preserves Sensibo casing", () => {
    expect(mapSelectedFanToSensibo("medium", ["Auto", "Medium", "High"])).toBe(
      "Medium",
    );
  });
});

describe("compressor min cycle helpers", () => {
  it("defers shutdown within min cycle window", () => {
    expect(shouldDeferPhysicalShutdown(120, 300)).toBe(true);
    expect(shouldDeferPhysicalShutdown(null, 300)).toBe(false);
  });

  it("allows shutdown after min cycle", () => {
    const elapsed = secondsSincePowerTransition(
      Date.parse("2026-10-22T21:00:00Z") / 1000,
      "2026-10-22 20:30:00",
    );
    expect(shouldDeferPhysicalShutdown(elapsed, 300)).toBe(false);
  });
});
