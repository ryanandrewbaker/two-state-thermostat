import { describe, expect, it } from "vitest";
import {
  evaluateFanConfirmation,
  evaluatePhysicalConverged,
  haTemplateBooleanPitfall,
} from "../homeassistant/lib/kitchen-climate-yaml-templates";
import {
  computePhysicalIntent,
  planActuatorCommands,
  shouldIssueFanCommand,
} from "../homeassistant/lib/kitchen-climate-actuator";

describe("HA template boolean pitfall", () => {
  it("treats lowercase string false as truthy (regression for fan_request_ok text)", () => {
    expect(haTemplateBooleanPitfall("false")).toBe(true);
    expect(haTemplateBooleanPitfall("true")).toBe(true);
  });
});

describe("evaluateFanConfirmation (YAML parity)", () => {
  it("manual high requires exact high, not physical auto", () => {
    const evaln = evaluateFanConfirmation("high", "auto", "high");
    expect(evaln.status).toBe("unconfirmed");
    expect(evaln.converged).toBe(false);
    expect(evaln.shouldCommand).toBe(true);
  });

  it("auto selection accepts physical auto as fallback", () => {
    const evaln = evaluateFanConfirmation("auto", "auto", "auto");
    expect(evaln.status).toBe("exact");
    expect(evaln.converged).toBe(true);
    expect(evaln.shouldCommand).toBe(false);
  });

  it("auto selection accepts high/medium as fallback without further commands", () => {
    const evaln = evaluateFanConfirmation("auto", "medium", "auto");
    expect(evaln.status).toBe("fallback");
    expect(evaln.converged).toBe(true);
    expect(evaln.shouldCommand).toBe(false);
  });

  it("manual high does not converge on profile alone when mapped speed differs", () => {
    const evaln = evaluateFanConfirmation("high", "high", "auto");
    expect(evaln.converged).toBe(false);
    expect(evaln.shouldCommand).toBe(true);
  });
});

describe("evaluatePhysicalConverged (YAML physical_converged if)", () => {
  const base = {
    desiredMode: "heat",
    actualMode: "heat",
    desiredTarget: 22,
    actualTarget: 22,
    desiredFan: "high",
    actualFan: "high",
    selectedFan: "high",
    fanModes: ["auto", "high", "medium", "low"],
  };

  it("is true when mode, temp, and exact fan match", () => {
    expect(evaluatePhysicalConverged(base)).toBe(true);
  });

  it("is false when manual high but physical auto (no silent convergence)", () => {
    expect(
      evaluatePhysicalConverged({ ...base, actualFan: "auto", selectedFan: "high" }),
    ).toBe(false);
  });

  it("is true when auto selected and physical medium (fallback)", () => {
    expect(
      evaluatePhysicalConverged({
        ...base,
        selectedFan: "auto",
        desiredFan: "auto",
        actualFan: "medium",
      }),
    ).toBe(true);
  });
});

describe("service-call decisions from convergence rules", () => {
  function maintainHeat(overrides: Record<string, unknown> = {}) {
    return {
      controllerState: "maintain" as const,
      direction: "heat" as const,
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "high",
      fanModes: ["auto", "high", "medium", "low"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "heat" as const,
      actualTarget: 22,
      actualFan: "auto",
      lastPowerOnEpoch: 10_000,
      lastPowerOffEpoch: null,
      nowEpoch: 10_100,
      ...overrides,
    };
  }

  it("issues set_fan_mode when user requested high but Sensibo reports auto", () => {
    const input = maintainHeat();
    expect(shouldIssueFanCommand("high", "auto", input.fanModes, "high")).toBe(true);
    const cmds = planActuatorCommands(input, { runIntent: 1, currentIntent: 1 });
    expect(cmds).toEqual([{ type: "set_fan_mode", fanMode: "high" }]);
  });

  it("issues no fan command when already exact", () => {
    const input = maintainHeat({ actualFan: "high" });
    expect(shouldIssueFanCommand("high", "high", input.fanModes, "high")).toBe(false);
    expect(planActuatorCommands(input, { runIntent: 1, currentIntent: 1 })).toEqual([
      { type: "noop" },
    ]);
  });

  it("does not loop fan commands when auto mode and physical medium", () => {
    const input = maintainHeat({
      selectedFan: "auto",
      actualFan: "medium",
    });
    const intent = computePhysicalIntent(input);
    expect(intent.desiredFan).toBe("auto");
    expect(planActuatorCommands(input, { runIntent: 1, currentIntent: 1 })).toEqual([
      { type: "noop" },
    ]);
  });
});
