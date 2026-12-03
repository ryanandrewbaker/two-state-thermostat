import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  evaluateFanConfirmation,
  evaluatePhysicalConverged,
} from "../homeassistant/lib/kitchen-climate-yaml-templates";

const packagesDir = join(import.meta.dirname, "../homeassistant/packages");

const REQUIRED_ACTUATOR_MARKERS = [
  "virtual_fan_only",
  "{% set should_fan = true %}",
  "{% set should_fan = false %}",
  "script.",
  "_ac_record_physical_command",
  "climate.set_hvac_mode",
  "climate.set_temperature",
  "climate.set_fan_mode",
  "climate.turn_off",
  "mode_ok and fan_ok",
  "fan_only_supported",
] as const;

function loadPackages(): { name: string; content: string }[] {
  return readdirSync(packagesDir)
    .filter((f) => f.endsWith("_auto_climate.yaml"))
    .map((name) => ({
      name,
      content: readFileSync(join(packagesDir, name), "utf8"),
    }));
}

describe("generated HA room packages", () => {
  const packages = loadPackages();

  it("includes kitchen and family_room packages", () => {
    const names = packages.map((p) => p.name).sort();
    expect(names).toContain("kitchen_auto_climate.yaml");
    expect(names).toContain("family_room_auto_climate.yaml");
  });

  for (const pkg of loadPackages()) {
    describe(pkg.name, () => {
      it("contains v0.6.5+ fan_only and convergence templates", () => {
        for (const marker of REQUIRED_ACTUATOR_MARKERS) {
          expect(pkg.content, `missing ${marker}`).toContain(marker);
        }
        expect(pkg.content).toContain("{% set fan_ok = false %}");
        expect(pkg.content).not.toMatch(
          /fan_request_ok:\s*>-\s*\n\s*{%[^%]+%}false{% endif %}/,
        );
      });

      it("records every physical climate service in actuator apply (instrumentation parity)", () => {
        const applyBlock = pkg.content.match(
          /kitchen_actuator_apply:|family_room_actuator_apply:/,
        );
        expect(applyBlock).toBeTruthy();
        const start = pkg.content.indexOf("_actuator_apply:");
        const end = pkg.content.indexOf("_actuator_resume_deferred:", start);
        const actuatorYaml = pkg.content.slice(start, end);
        const recordCalls = (
          actuatorYaml.match(/script\.\w+_ac_record_physical_command/g) ?? []
        ).length;
        const climateServices = (
          actuatorYaml.match(
            /action: climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)/g,
          ) ?? []
        ).length;
        expect(recordCalls).toBe(climateServices);
        expect(recordCalls).toBe(7);
      });

      it("does not use string fan_request_ok in convergence (HA boolean pitfall)", () => {
        expect(pkg.content).not.toContain("fan_request_ok and");
        expect(pkg.content).not.toContain("fan_request_ok == 'false'");
      });

      it("includes authoritative shutoff timer entities and expiry guard", () => {
        const roomPrefix = pkg.name.replace("_auto_climate.yaml", "");
        expect(pkg.content).toContain(`timer.${roomPrefix}_climate_shutoff`);
        expect(pkg.content).toContain(
          `input_datetime.${roomPrefix}_climate_shutoff_expires`,
        );
        expect(pkg.content).toContain(`${roomPrefix}_climate_shutoff_confirm:`);
        expect(pkg.content).toContain(`${roomPrefix}_climate_shutoff_cancel:`);
        expect(pkg.content).toContain(`${roomPrefix}_climate_shutoff_execute:`);
        expect(pkg.content).toContain(`script.${roomPrefix}_climate_shutoff_execute`);
        expect(pkg.content).toContain("expires_ts > 0 and expires_ts <= now_ts + 120");
        expect(pkg.content).toContain(`input_boolean.${roomPrefix}_dry_active`);
        expect(pkg.content).toContain(`${roomPrefix}_climate_shutoff_lifecycle:`);
        expect(pkg.content).toContain(`${roomPrefix}_climate_shutoff_expires_epoch:`);
        expect(pkg.content).toMatch(/climate_shutoff_lifecycle:[\s\S]*mode: queued/);
        expect(pkg.content).toContain("operation: startup_reconcile");
        expect(pkg.content).toContain(
          `input_boolean.${roomPrefix}_climate_startup_complete`,
        );
      });
    });
  }
});

describe("YAML template decisions (parity with homeassistant/lib)", () => {
  it("manual high + physical auto is not converged in any room logic", () => {
    const evaln = evaluateFanConfirmation("high", "auto", "high");
    expect(
      evaluatePhysicalConverged({
        desiredMode: "heat",
        actualMode: "heat",
        desiredTarget: 22,
        actualTarget: 22,
        desiredFan: "high",
        actualFan: "auto",
        selectedFan: "high",
        fanModes: ["auto", "high", "medium"],
      }),
    ).toBe(false);
    expect(evaln.shouldCommand).toBe(true);
  });

  it("virtual fan_only suspends band control via idle + physical fan path markers", () => {
    const family = readFileSync(
      join(packagesDir, "family_room_auto_climate.yaml"),
      "utf8",
    );
    expect(family).toContain(
      "states('climate.family_room_auto_climate') == 'fan_only'",
    );
    expect(family).toContain("{% elif virtual_fan_only %}");
    expect(family).toContain("desired_mode in ['fan','fan_only']");
  });

  it("family room uses audited couch sensor and physical current_temperature", () => {
    const family = readFileSync(
      join(packagesDir, "family_room_auto_climate.yaml"),
      "utf8",
    );
    expect(family).toContain("sensor.familyroom_temperature_couch_temperature");
    expect(family).toContain(
      "state_attr('climate.family_room_ac', 'current_temperature')",
    );
    expect(family).not.toContain("sensor.family_room_temperature_feels_like");
    expect(family).not.toContain("sensor.family_room_temperature')");
  });
});
