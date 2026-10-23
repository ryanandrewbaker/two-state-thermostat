# Home Assistant climate packages

Reference packages for the **Two State Thermostat** card.

| Room | File | Source |
|------|------|--------|
| Kitchen | `packages/kitchen_auto_climate.yaml` | Hand-maintained (reference) |
| Family Room | `packages/family_room_auto_climate.yaml` | Generated from Kitchen + `rooms/family_room.json` |

Whole-house audit: `AUDIT.md`. Competing automations: `COMPETING_CONTROLS.md`.

```bash
npm run generate:climate-packages   # after editing homeassistant/rooms/*.json
```

Copy the relevant `packages/*_auto_climate.yaml` into HA `config/packages/`.

## Kitchen package notes

## Actuator model

- **Latest-state wins:** the actuator automation uses `mode: restart` and bumps `input_number.kitchen_actuator_intent` before each run of `script.kitchen_actuator_apply` (also `mode: restart`). Stale runs abort when the intent changes.
- **Min-cycle deferral:** deferred start/stop schedules `timer.kitchen_ac_min_cycle_hold` and `input_select.kitchen_ac_deferred_action`. When the timer finishes, `Kitchen Auto Climate: Deferred min-cycle reconcile` runs a fresh apply. Startup guard calls `script.kitchen_actuator_resume_deferred` after the 45s guard.
- **User off:** turning `climate.kitchen_auto_climate` off bypasses deferred shutdown (virtual climate off).

## Diagnostics

After deploying the updated package, filter **Settings → System → Logs** for:

`KITCHEN_CLIMATE_DEBUG session=16f286`

State controller and actuator automations emit structured debug lines while this package version is deployed.

## Card attributes

Expose these on `climate.kitchen_auto_climate` via `homeassistant.customize` or the `customize` integration so the card discovers helpers:

```yaml
climate.kitchen_auto_climate:
  two_state_thermostat: true
  temperature_entity: sensor.kitchen_control_temperature
  operating_state_entity: sensor.kitchen_auto_operating_state
  fan_auto_entity: input_boolean.kitchen_fan_automatic
  fan_override_entity: input_select.kitchen_fan_override
  effective_fan_entity: sensor.kitchen_effective_fan_mode
  recommended_fan_entity: sensor.kitchen_automatic_fan_recommendation
  boost_script_entity: script.kitchen_climate_boost
  boost_cancel_script_entity: script.kitchen_climate_cancel_boost
  boost_active_entity: input_boolean.kitchen_climate_boost
  boost_timer_entity: timer.kitchen_climate_boost
  dry_entity: switch.kitchen_dry_mode
  humidity_entity: sensor.kitchen_humidity
```

`sensor.kitchen_effective_fan_mode` reports the **physical** Sensibo fan mode (`reported_fan` attribute duplicates state for dashboards). Use `requested_fan` and `fan_confirmed` to show pending fan commands.

## Deploy

1. Copy `packages/kitchen_auto_climate.yaml` into your HA `config/packages/`.
2. **Developer Tools → YAML → Check configuration**, then reload **Template**, **Scripts**, and **Automations** (new helpers/scripts require a config check; prefer a full restart if entities fail to appear).
3. Confirm `input_number.kitchen_actuator_intent`, `input_select.kitchen_ac_deferred_action`, and `timer.kitchen_ac_min_cycle_hold` exist.
