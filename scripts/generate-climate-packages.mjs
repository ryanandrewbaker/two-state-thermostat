#!/usr/bin/env node
/**
 * Generate per-room HA packages from kitchen_auto_climate.yaml (reference) + room JSON.
 * Kitchen package is hand-maintained; other rooms are generated outputs.
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = join(root, "homeassistant/packages/kitchen_auto_climate.yaml");
const roomsDir = join(root, "homeassistant/rooms");
const packagesDir = join(root, "homeassistant/packages");

function buildControlTemperatureBlock(sources, title) {
  const avail = sources.map((s) => `is_number(states('${s.entity}'))`).join(" or ");
  const setSrc = sources
    .map((s, i) => `          {% set src${i} = states('${s.entity}') %}`)
    .join("\n");
  const accum = sources
    .map(
      (s, i) =>
        `          {% if is_number(src${i}) %}{% set ns.values = ns.values + [src${i} | float] %}{% endif %}`,
    )
    .join("\n");
  const attrs = sources
    .map(
      (s) =>
        `          ${s.label}: >-\n` +
        `            {% set value = states('${s.entity}') %}\n` +
        `            {{ value | float | round(1) if is_number(value) else none }}`,
    )
    .join("\n");

  return `      - name: ${title} Control Temperature
        unique_id: PLACEHOLDER_control_temperature
        device_class: temperature
        state_class: measurement
        unit_of_measurement: "°C"
        availability: >-
          {{ ${avail} }}
        state: >-
${setSrc}
          {% set ns = namespace(values=[]) %}
${accum}
          {{ ((ns.values | sum) / (ns.values | count)) | round(1) if ns.values | count > 0 else none }}
        attributes:
${attrs}
          calculation: equal_average`;
}

function applyRoomConfig(yaml, config) {
  const id = config.room_id;
  const title = config.display_name;
  let out = yaml;

  const controlBlock = buildControlTemperatureBlock(config.control_temperature_sources, title);
  out = out.replace(
    /      - name: Kitchen Control Temperature[\s\S]*?calculation: equal_average/,
    controlBlock,
  );

  out = out.replace(
    /^# KITCHEN AUTO CLIMATE \(package\)[\s\S]*?^###############################################################################\n\n/m,
    `# ${title.toUpperCase()} AUTO CLIMATE (package)\n#\n# Generated from kitchen_auto_climate.yaml — run: npm run generate:climate-packages\n# Room config: homeassistant/rooms/${id}.json\n#\n\n`,
  );

  out = out.replaceAll("climate.kitchen_ac", config.physical_climate);
  out = out.replaceAll("KITCHEN_CLIMATE_DEBUG session=16f286", config.debug_log_prefix);
  out = out.replaceAll("kitchen_auto_climate", `${id}_auto_climate`);
  out = out.replaceAll("Kitchen Auto Climate", `${title} Auto Climate`);
  out = out.replaceAll("Kitchen Climate", `${title} Climate`);
  out = out.replaceAll("Kitchen AC", `${title} AC`);
  out = out.replaceAll("Kitchen ", `${title} `);
  out = out.replaceAll("kitchen_", `${id}_`);
  out = out.replaceAll("unique_id: PLACEHOLDER_control_temperature", `unique_id: ${id}_control_temperature`);

  return out;
}

const template = readFileSync(templatePath, "utf8");
for (const file of readdirSync(roomsDir).filter((f) => f.endsWith(".json"))) {
  const config = JSON.parse(readFileSync(join(roomsDir, file), "utf8"));
  if (config.room_id === "kitchen") {
    continue;
  }
  const outPath = join(packagesDir, config.package_file);
  writeFileSync(outPath, applyRoomConfig(template, config), "utf8");
  console.log(`Wrote ${outPath}`);
}
