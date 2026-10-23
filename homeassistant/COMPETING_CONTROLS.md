# Competing physical climate controls

The Two State Thermostat **card** must not call `climate.set_*` on the physical Sensibo entity. If another automation also drives the same `climate.<room>_ac`, the split will beep and state will oscillate.

## Kitchen — `Kitchen AC Temperature Control`

**Historical issue:** This automation ran alongside `Kitchen Auto Climate: Apply physical state` / `script.kitchen_actuator_apply` and issued parallel `climate.*` calls on `climate.kitchen_ac`, causing **continuous Sensibo beeping**.

**Production resolution (2026-10-23):** Operator **disabled** `Kitchen AC Temperature Control` in Home Assistant. **Confirmed: beeping stopped.**

**Current expectation:**

- **Kitchen AC Temperature Control** remains **disabled** (do not re-enable while the package actuator is authoritative).
- **Kitchen Auto Climate: Apply physical state** is the sole intended writer to `climate.kitchen_ac`.
- Monitor `input_number.kitchen_ac_command_count` and logs (`KITCHEN_CLIMATE_DEBUG`) after any automation changes.

The automation exists only on the HA instance, not in this git repository.

## Family Room and other rooms

Use `homeassistant/tools/export-climate-audit.sh` (see `OPERATOR_HA_EXPORT.md`) to list automations and scripts that call `climate.set_*` on each physical entity. Disable or refactor any writer that is not the matching `<Room> Auto Climate: Apply physical state` package automation.
