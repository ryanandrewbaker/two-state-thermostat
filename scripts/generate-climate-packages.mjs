#!/usr/bin/env node
/**
 * Generate per-room HA packages from kitchen_auto_climate.yaml + audited room JSON.
 * Skips rooms unless audit_status === "confirmed" && generate_package === true.
 */
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = join(root, "homeassistant/packages/kitchen_auto_climate.yaml");
const roomsDir = join(root, "homeassistant/rooms");
const packagesDir = join(root, "homeassistant/packages");

function jinjaValueExpr(source) {
  if (source.type === "entity_state") {
    return `states('${source.entity}')`;
  }
  if (source.type === "climate_attribute") {
    return `state_attr('${source.entity}', '${source.attribute}')`;
  }
  throw new Error(`Unknown source type: ${source.type}`);
}

function buildControlTemperatureBlock(controlTemp, title, roomId) {
  const sources = controlTemp.sources;
  const avail = sources.map((s) => `is_number(${jinjaValueExpr(s)})`).join(" or ");
  const setSrc = sources
    .map((s, i) => `          {% set src${i} = ${jinjaValueExpr(s)} %}`)
    .join("\n");
  const accum = sources
    .map(
      (_, i) =>
        `          {% if is_number(src${i}) %}{% set ns.values = ns.values + [src${i} | float] %}{% endif %}`,
    )
    .join("\n");
  const attrs = sources
    .map(
      (s) =>
        `          ${s.label}: >-\n` +
        `            {% set value = ${jinjaValueExpr(s)} %}\n` +
        `            {{ value | float | round(1) if is_number(value) else none }}`,
    )
    .join("\n");

  const calc = controlTemp.calculation ?? "equal_average";

  return `      - name: ${title} Control Temperature
        unique_id: ${roomId}_control_temperature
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
          calculation: ${calc}`;
}

function applyRoomConfig(yaml, config) {
  const id = config.room_id;
  const title = config.display_name;
  let out = yaml;

  if (!config.control_temperature?.sources?.length) {
    throw new Error(`${id}: control_temperature.sources required for generation`);
  }

  const controlBlock = buildControlTemperatureBlock(config.control_temperature, title, id);
  out = out.replace(
    /      - name: Kitchen Control Temperature[\s\S]*?calculation: equal_average/,
    controlBlock,
  );

  out = out.replace(
    /^# KITCHEN AUTO CLIMATE \(package\)[\s\S]*?^###############################################################################\n\n/m,
    `# ${title.toUpperCase()} AUTO CLIMATE (package)\n#\n# Generated — npm run generate:climate-packages\n# Audit: homeassistant/rooms/${id}.json (audit_status=${config.audit_status})\n#\n\n`,
  );

  out = out.replaceAll("climate.kitchen_ac", config.physical_climate);
  out = out.replaceAll("KITCHEN_CLIMATE_DEBUG session=16f286", config.debug_log_prefix);
  out = out.replaceAll("kitchen_auto_climate", `${id}_auto_climate`);
  out = out.replaceAll("Kitchen Auto Climate", `${title} Auto Climate`);
  out = out.replaceAll("Kitchen Climate", `${title} Climate`);
  out = out.replaceAll("Kitchen AC", `${title} AC`);
  out = out.replaceAll("Kitchen ", `${title} `);
  out = out.replaceAll("kitchen_", `${id}_`);

  return out;
}

const template = readFileSync(templatePath, "utf8");

for (const file of readdirSync(roomsDir).filter((f) => f.endsWith(".json"))) {
  const config = JSON.parse(readFileSync(join(roomsDir, file), "utf8"));
  const outPath = config.package_file
    ? join(packagesDir, config.package_file)
    : null;

  if (config.room_id === "kitchen" || !config.generate_package) {
    continue;
  }

  if (config.audit_status !== "confirmed") {
    console.warn(`Skip ${file}: audit_status=${config.audit_status}`);
    if (outPath && existsSync(outPath) && config.audit_status === "blocked") {
      console.warn(`  (left existing ${outPath} unchanged — remove manually if invalid)`);
    }
    continue;
  }

  if (!outPath) {
    throw new Error(`${file}: package_file required when generate_package is true`);
  }

  writeFileSync(outPath, applyRoomConfig(template, config), "utf8");
  console.log(`Wrote ${outPath}`);
}
