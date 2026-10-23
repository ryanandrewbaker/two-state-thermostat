# Competing physical climate controls

The Two State Thermostat **card** must not call `climate.set_*` on the physical Sensibo entity. If another automation also drives the same `climate.<room>_ac`, the split will beep and state will oscillate.

## Kitchen — `Kitchen AC Temperature Control`

**Status:** Reported active on production; conflicts with `Kitchen Auto Climate: Apply physical state` / `script.kitchen_actuator_apply`.

**Symptoms:** Continuous Sensibo beeps while Kitchen package actuator is enabled.

**Resolution (operator, on HA):**

1. **Settings → Automations & scenes** → find **Kitchen AC Temperature Control**.
2. Open **Traces** (if enabled) and confirm it calls `climate.set_temperature` or `climate.set_hvac_mode` on `climate.kitchen_ac`.
3. **Disable** the automation (or remove its actions targeting `climate.kitchen_ac`).
4. Leave **Kitchen Auto Climate: Apply physical state** enabled as the sole writer.
5. Verify `input_number.kitchen_ac_command_count` only increments on intentional user/controller changes.

Do **not** delete from this git repository — the automation lives only on the HA instance.

## Family Room and other rooms

Repeat the grep procedure in `homeassistant/AUDIT.md` for each `climate.<room>_ac`. Disable any automation that is not the matching `<Room> Auto Climate: Apply physical state` package automation.
