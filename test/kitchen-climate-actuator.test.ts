import { describe, expect, it } from "vitest";
import { computeKitchenClimateController } from "../homeassistant/lib/kitchen-climate-state-machine";
import {
  ActuatorSimulator,
  MIN_CYCLE_SECONDS,
  computePhysicalIntent,
  deferredHoldSeconds,
  minCycleHoldSecondsFromTimestamps,
  effectiveFanDisplay,
  fanRetryStillRelevant,
  isActuatorConverged,
  isKitchenAcControllable,
  planActuatorCommands,
  shouldCancelSupersededDefer,
  shouldDeferPhysicalShutdown,
  shouldDeferPhysicalStart,
} from "../homeassistant/lib/kitchen-climate-actuator";

function basePhysical(
  overrides: Partial<Parameters<typeof planActuatorCommands>[0]> = {},
) {
  return {
    controllerState: "maintain" as const,
    direction: "heat" as const,
    virtualClimateOn: true,
    dryActive: false,
    selectedFan: "medium",
    fanModes: ["auto", "low", "medium", "high"],
    baseLow: 21,
    baseHigh: 24,
    manualBoost: false,
    actualMode: "off" as const,
    actualTarget: 20,
    actualFan: "",
    lastPowerOnEpoch: null,
    lastPowerOffEpoch: 1000,
    nowEpoch: 1100,
    virtualFanOnly: false,
    ...overrides,
  };
}

describe("computePhysicalIntent", () => {
  it("maps maintain heating to heat mode and maintain target", () => {
    const intent = computePhysicalIntent(
      basePhysical({ actualMode: "heat", controllerState: "maintain" }),
    );
    expect(intent.desiredMode).toBe("heat");
    expect(intent.desiredTarget).toBe(22);
    expect(intent.desiredFan).toBe("medium");
  });
});

describe("stale queued intent", () => {
  it("does not emit commands when run intent is older than current intent", () => {
    const input = basePhysical({ actualMode: "heat" });
    expect(planActuatorCommands(input, { runIntent: 1, currentIntent: 2 })).toEqual([
      { type: "noop" },
    ]);
  });

  it("simulator: stale run after OFF intent does not turn unit back on", () => {
    const sim = new ActuatorSimulator({
      controllerState: "maintain",
      direction: "heat",
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "medium",
      fanModes: ["medium", "high"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "heat",
      actualTarget: 22,
      actualFan: "medium",
      lastPowerOnEpoch: 5000,
      lastPowerOffEpoch: null,
    });
    sim.bumpIntent(6000);
    const staleRun = sim.intent;
    sim.bumpIntent(6001);
    sim.physical.controllerState = "idle";
    const cmds = sim.runIntent(staleRun);
    expect(cmds).toEqual([{ type: "noop" }]);
    expect(sim.physical.actualMode).toBe("heat");
  });

  it("simulator: latest intent run converges after rapid changes", () => {
    const sim = new ActuatorSimulator({
      controllerState: "maintain",
      direction: "heat",
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "high",
      fanModes: ["high", "medium"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "off",
      actualTarget: 20,
      actualFan: "",
      lastPowerOnEpoch: null,
      lastPowerOffEpoch: 0,
    });
    const onAt = MIN_CYCLE_SECONDS + 10;
    const r1 = sim.bumpIntent(onAt);
    sim.applyCommands(sim.runIntent(r1), r1);
    expect(sim.physical.actualMode).toBe("heat");

    sim.physical.controllerState = "idle";
    const r2 = sim.bumpIntent(onAt + MIN_CYCLE_SECONDS + 5);
    const offPlan = sim.runIntent(r2);
    expect(offPlan.some((c) => c.type === "turn_off")).toBe(true);
    sim.applyCommands(offPlan, r2);
    expect(sim.physical.actualMode).toBe("off");
  });
});

describe("deferred min-cycle", () => {
  it("defers start when off too recently", () => {
    const input = basePhysical({
      actualMode: "off",
      lastPowerOffEpoch: 1000,
      nowEpoch: 1200,
    });
    const intent = computePhysicalIntent(input);
    expect(shouldDeferPhysicalStart(input, intent)).toBe(true);
    const hold = deferredHoldSeconds(input, "start");
    expect(hold).toBe(MIN_CYCLE_SECONDS - 200);
  });

  it("schedules and executes deferred start after hold", () => {
    const sim = new ActuatorSimulator({
      controllerState: "maintain",
      direction: "heat",
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "medium",
      fanModes: ["medium"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "off",
      actualTarget: 20,
      actualFan: "",
      lastPowerOnEpoch: null,
      lastPowerOffEpoch: 1000,
    });
    const run = sim.bumpIntent(1100);
    const defer = sim.runIntent(run);
    expect(defer[0]).toMatchObject({ type: "defer", action: "start" });
    sim.applyCommands(defer, run);
    sim.tickDeferred(1000 + MIN_CYCLE_SECONDS + 1);
    expect(sim.physical.actualMode).toBe("heat");
  });

  it("cancels deferred stop when user turns virtual climate off", () => {
    const input = basePhysical({
      actualMode: "heat",
      lastPowerOnEpoch: 1000,
      nowEpoch: 1100,
      virtualClimateOn: false,
    });
    const intent = computePhysicalIntent({
      ...input,
      controllerState: "idle",
    });
    expect(shouldDeferPhysicalShutdown(input, intent)).toBe(false);
  });

  it("defers shutdown while compressor min cycle active", () => {
    const input = basePhysical({
      controllerState: "idle",
      actualMode: "heat",
      lastPowerOnEpoch: 1000,
      nowEpoch: 1200,
      lastPowerOffEpoch: null,
    });
    const intent = computePhysicalIntent(input);
    expect(intent.desiredMode).toBe("off");
    expect(shouldDeferPhysicalShutdown(input, intent)).toBe(true);
  });
});

describe("fan behaviour", () => {
  it("automatic fan off does not change HVAC state machine output", () => {
    const heating = computeKitchenClimateController({
      climateOn: true,
      virtualFanOnly: false,
      temperature: 21.5,
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      heatDemandActive: false,
      coolDemandActive: false,
      fanAutomatic: false,
      currentState: "maintain",
      currentDirection: "heat",
    });
    const cooling = computeKitchenClimateController({
      ...{
        climateOn: true,
        virtualFanOnly: false,
        baseLow: 21,
        baseHigh: 24,
        manualBoost: false,
        heatDemandActive: false,
        coolDemandActive: false,
        fanAutomatic: false,
        currentState: "maintain",
        currentDirection: "cool",
      },
      temperature: 23.5,
    });
    expect(heating.desiredState).toBe("maintain");
    expect(cooling.desiredState).toBe("maintain");
    expect(heating.applyAutomaticFanStage).toBe(false);
  });

  it("fan retry skipped when requested fan changed during pending retry", () => {
    const input = basePhysical({
      actualMode: "heat",
      actualFan: "low",
      selectedFan: "high",
    });
    expect(fanRetryStillRelevant(input, "high")).toBe(true);
    const changed = basePhysical({
      actualMode: "heat",
      actualFan: "low",
      selectedFan: "medium",
    });
    expect(fanRetryStillRelevant(changed, "high")).toBe(false);
  });

  it("effective fan display uses physical state not helper", () => {
    const view = effectiveFanDisplay("heat", "low", "high");
    expect(view.reported).toBe("low");
    expect(view.requested).toBe("high");
    expect(view.confirmed).toBe(false);
  });
});

describe("superseded defer and availability", () => {
  it("cancels deferred stop when heating is requested again", () => {
    expect(shouldCancelSupersededDefer("stop", "heat", "heat")).toBe(true);
  });

  it("does not plan commands when Sensibo state is unavailable", () => {
    const input = basePhysical({ actualMode: "unavailable" as "off" });
    expect(planActuatorCommands(input, { runIntent: 1, currentIntent: 1 })).toEqual([
      { type: "noop" },
    ]);
    expect(isKitchenAcControllable("unavailable")).toBe(false);
  });
});

describe("heat → idle → heat within min-cycle", () => {
  function heatingSim() {
    return new ActuatorSimulator({
      controllerState: "maintain",
      direction: "heat",
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "medium",
      fanModes: ["medium"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "heat",
      actualTarget: 22,
      actualFan: "medium",
      lastPowerOnEpoch: 1000,
      lastPowerOffEpoch: null,
    });
  }

  it("pending defer stop only: resume heating cancels defer, Sensibo stays on", () => {
    const sim = heatingSim();
    sim.physical.controllerState = "idle";
    const idleRun = sim.bumpIntent(1100);
    const idleCmds = sim.applyScriptRun(idleRun);
    expect(idleCmds[0]).toMatchObject({ type: "defer", action: "stop" });
    expect(sim.physical.actualMode).toBe("heat");
    expect(sim.deferredAction).toBe("stop");
    expect(sim.physical.lastPowerOffEpoch).toBeNull();

    sim.physical.controllerState = "maintain";
    const heatRun = sim.bumpIntent(1150);
    const heatCmds = sim.applyScriptRun(heatRun);
    expect(sim.deferredAction).toBe("none");
    expect(sim.physical.actualMode).toBe("heat");
    expect(heatCmds.some((c) => c.type === "turn_off")).toBe(false);
    expect(heatCmds.some((c) => c.type === "defer" && c.action === "start")).toBe(
      false,
    );
  });

  it("after shutdown was sent: re-heat within min-cycle defers start", () => {
    const sim = heatingSim();
    sim.physical.controllerState = "idle";
    sim.physical.nowEpoch = 1000 + MIN_CYCLE_SECONDS + 10;
    const offRun = sim.bumpIntent(sim.physical.nowEpoch);
    const offCmds = sim.applyScriptRun(offRun);
    expect(offCmds).toEqual([{ type: "turn_off" }]);
    expect(sim.physical.actualMode).toBe("off");
    expect(sim.physical.lastPowerOffEpoch).toBe(sim.physical.nowEpoch);

    sim.physical.controllerState = "maintain";
    sim.physical.nowEpoch += 60;
    const onRun = sim.bumpIntent(sim.physical.nowEpoch);
    const onCmds = sim.applyScriptRun(onRun);
    expect(onCmds[0]).toMatchObject({ type: "defer", action: "start" });
  });

  it("HA restart (timer lost): reschedule defer stop from last_power_on, no early off", () => {
    const input = basePhysical({
      controllerState: "idle",
      actualMode: "heat",
      lastPowerOnEpoch: 1000,
      nowEpoch: 1120,
      lastPowerOffEpoch: null,
    });
    expect(minCycleHoldSecondsFromTimestamps(input, "stop")).toBe(180);
    expect(deferredHoldSeconds(input, "stop")).toBe(180);
    const plan = planActuatorCommands(input, { runIntent: 1, currentIntent: 1 });
    expect(plan).toEqual([{ type: "defer", action: "stop", holdSeconds: 180 }]);

    const sim = heatingSim();
    sim.physical.controllerState = "idle";
    const r1 = sim.bumpIntent(1100);
    sim.applyScriptRun(r1);
    sim.deferredFireEpoch = null;
    const resumeRun = sim.bumpIntent(1120);
    const resumeCmds = sim.applyScriptRun(resumeRun);
    expect(resumeCmds[0]).toMatchObject({
      type: "defer",
      action: "stop",
      holdSeconds: 180,
    });
    expect(sim.physical.actualMode).toBe("heat");
  });
});

describe("failure scenario simulations", () => {
  it("2: off → on immediately after user off uses defer start", () => {
    const sim = new ActuatorSimulator({
      controllerState: "idle",
      direction: "heat",
      virtualClimateOn: false,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "low",
      fanModes: ["low"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "heat",
      actualTarget: 22,
      actualFan: "low",
      lastPowerOnEpoch: 500,
      lastPowerOffEpoch: null,
    });
    const offRun = sim.bumpIntent(600);
    sim.applyCommands(sim.runIntent(offRun), offRun);
    sim.physical.virtualClimateOn = true;
    sim.physical.controllerState = "maintain";
    const onRun = sim.bumpIntent(650);
    expect(sim.runIntent(onRun)[0]).toMatchObject({ type: "defer" });
  });

  it("3: rapid fan changes keep latest intent only", () => {
    const sim = new ActuatorSimulator({
      controllerState: "maintain",
      direction: "heat",
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "high",
      fanModes: ["high", "medium", "low"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "heat",
      actualTarget: 22,
      actualFan: "high",
      lastPowerOnEpoch: MIN_CYCLE_SECONDS + 100,
      lastPowerOffEpoch: null,
    });
    const r1 = sim.bumpIntent(100);
    sim.physical.selectedFan = "low";
    const r2 = sim.bumpIntent(101);
    expect(sim.runIntent(r1)).toEqual([{ type: "noop" }]);
    const plan = sim.runIntent(r2);
    expect(plan.some((c) => c.type === "set_fan_mode")).toBe(true);
  });
});

describe("virtual fan_only", () => {
  it("plans physical fan HVAC when virtual thermostat is fan_only", () => {
    const input = basePhysical({
      controllerState: "idle",
      virtualFanOnly: true,
      virtualClimateOn: true,
      actualMode: "off",
      lastPowerOffEpoch: 100,
      nowEpoch: 500,
      selectedFan: "medium",
      fanModes: ["auto", "medium", "high", "fan"],
    });
    const intent = computePhysicalIntent(input);
    expect(intent.desiredMode).toBe("fan");
    const cmds = planActuatorCommands(input, { runIntent: 1, currentIntent: 1 });
    expect(cmds).toContainEqual({ type: "set_hvac_mode", mode: "fan" });
  });

  it("prefers virtual fan_only over maintain controller state (no heat/cool fight)", () => {
    const input = basePhysical({
      controllerState: "maintain",
      direction: "cool",
      virtualFanOnly: true,
      virtualClimateOn: true,
      actualMode: "cool",
      actualTarget: 22,
      actualFan: "medium",
      selectedFan: "medium",
      fanModes: ["auto", "medium", "high", "fan"],
      lastPowerOnEpoch: 5000,
      nowEpoch: 5100,
    });
    const intent = computePhysicalIntent(input);
    expect(intent.desiredMode).toBe("fan");
    expect(intent.desiredTarget).toBeNull();
    const cmds = planActuatorCommands(input, { runIntent: 1, currentIntent: 1 });
    expect(cmds).toContainEqual({ type: "set_hvac_mode", mode: "fan" });
  });

  it("starts fan from off without compressor min-cycle defer", () => {
    const input = basePhysical({
      controllerState: "idle",
      virtualFanOnly: true,
      virtualClimateOn: true,
      actualMode: "off",
      lastPowerOffEpoch: 1000,
      nowEpoch: 1100,
      selectedFan: "high",
      fanModes: ["high", "medium", "fan"],
    });
    expect(shouldDeferPhysicalStart(input, computePhysicalIntent(input))).toBe(false);
    const cmds = planActuatorCommands(input, { runIntent: 1, currentIntent: 1 });
    expect(cmds).toContainEqual({ type: "set_hvac_mode", mode: "fan" });
  });
});

describe("service call sequences", () => {
  it("emits no commands when physical state already matches desired", () => {
    const input = basePhysical({
      controllerState: "maintain",
      actualMode: "heat",
      actualTarget: 22,
      actualFan: "medium",
      selectedFan: "medium",
      lastPowerOnEpoch: 5000,
      nowEpoch: 5100,
    });
    expect(isActuatorConverged(input, computePhysicalIntent(input))).toBe(true);
    expect(planActuatorCommands(input, { runIntent: 1, currentIntent: 1 })).toEqual([
      { type: "noop" },
    ]);
  });

  it("second apply after convergence issues no further HVAC or fan commands", () => {
    const sim = new ActuatorSimulator({
      controllerState: "maintain",
      direction: "heat",
      virtualClimateOn: true,
      virtualFanOnly: false,
      dryActive: false,
      selectedFan: "medium",
      fanModes: ["medium", "high"],
      baseLow: 21,
      baseHigh: 24,
      manualBoost: false,
      actualMode: "heat",
      actualTarget: 22,
      actualFan: "medium",
      lastPowerOnEpoch: 5000,
      lastPowerOffEpoch: null,
    });
    const r1 = sim.bumpIntent(6000);
    const first = sim.applyScriptRun(r1);
    expect(first.filter((c) => c.type !== "noop")).toHaveLength(0);
    const r2 = sim.bumpIntent(6001);
    const second = sim.applyScriptRun(r2);
    expect(second.filter((c) => c.type !== "noop")).toHaveLength(0);
  });
});

describe("manual OFF priority", () => {
  it("plans immediate turn_off when virtual climate off despite min cycle", () => {
    const input = basePhysical({
      controllerState: "idle",
      virtualClimateOn: false,
      actualMode: "heat",
      lastPowerOnEpoch: 1000,
      nowEpoch: 1100,
    });
    const intent = computePhysicalIntent(input);
    expect(shouldDeferPhysicalShutdown(input, intent)).toBe(false);
    const cmds = planActuatorCommands(input, { runIntent: 1, currentIntent: 1 });
    expect(cmds).toEqual([{ type: "turn_off" }]);
  });
});
