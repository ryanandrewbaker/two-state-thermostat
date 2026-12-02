# Kitchen climate — deployment readiness

## Configuration parity (this review)

| Source | Status |
|--------|--------|
| **Repo package** | `homeassistant/packages/kitchen_auto_climate.yaml` (modified) |
| **Live Home Assistant** | **Not accessible** from this environment (no `ha` CLI, no config mount, no API token) |
| **Historical baseline** | Kitchen package YAML pasted in chat (pre-fix deployment) |

**Do not overwrite live config without diffing** the file on your HA host against this package.

### Files touched by kitchen reliability work

- `homeassistant/packages/kitchen_auto_climate.yaml`
- `homeassistant/lib/kitchen-climate-state-machine.ts`
- `homeassistant/lib/kitchen-climate-actuator.ts`
- `homeassistant/README.md`
- `homeassistant/DEPLOYMENT.md` (this file)
- `test/kitchen-climate-state-machine.test.ts`
- `test/kitchen-climate-actuator.test.ts`
- `CHANGELOG.md` (Unreleased note)

### Functional delta vs historical pasted YAML

| Area | Historical | Package (new) |
|------|------------|----------------|
| State controller | `not maintain_enabled` → **idle** (bug) | Temperature bands only; fan auto affects staging only |
| DST demand | Raw `kitchen_auto_*_demand` | **Debounced** binary sensors (12s on / 45s off) |
| Actuator | Inline automation, `mode: restart` | **`script.kitchen_actuator_apply`**, intent counter, `mode: restart` on automation + script |
| Min-cycle | Stop only (no timer) | **Deferred** start/stop + `timer.kitchen_ac_min_cycle_hold` + reconcile automation |
| Power timestamps | None | `input_datetime.kitchen_ac_last_power_on/off` |
| Effective fan sensor | Helper override when on | **Physical** `fan_mode` + `requested_fan` / `fan_confirmed` |
| New entities | — | `kitchen_actuator_intent`, `kitchen_ac_deferred_action`, debounced demand sensors, min-cycle timer |

**Preserved:** Dry scripts/switch, Boost timer/scripts, comfort persist, startup guard (45s), DST climate, fan proxy entity, template sensors, operating state.

### Obtain live config (operator)

```bash
# On HA host (example paths)
cat /config/packages/kitchen_auto_climate.yaml
# or
ha core check   # after merging candidate file into a staging config
```

Compare with:

```bash
diff -u /path/to/live/kitchen_auto_climate.yaml \
  /path/to/two-state-thermostat/homeassistant/packages/kitchen_auto_climate.yaml
```

Merge any **live-only** customisations before deploy.

## Home Assistant validation

| Check | Result |
|-------|--------|
| Ruby `YAML.load_file` (syntax) | Pass |
| `ha core check` | **Not run** (no HA instance here) |
| Script `condition` in `repeat` | **Fixed** — use `if/then` so a satisfied fan does not fail the script |
| `input_number.initial` | **Removed** (not valid for YAML `input_number`) |

**Required on deploy:** Developer Tools → **Check configuration**, then reload Template / Scripts / Automations. **Full restart** recommended first time (new helpers + timer).

## Deployment steps

1. Back up live package: `cp packages/kitchen_auto_climate.yaml packages/kitchen_auto_climate.yaml.bak.$(date +%Y%m%d)`
2. Copy repo `homeassistant/packages/kitchen_auto_climate.yaml` → HA `config/packages/`
3. **Check configuration**
4. Restart Home Assistant **or** reload Template, Scripts, Automations (restart if entities missing)
5. Verify entities: `input_number.kitchen_actuator_intent`, `input_select.kitchen_ac_deferred_action`, `timer.kitchen_ac_min_cycle_hold`, debounced demand binary sensors
6. Run [live verification checklist](#live-verification-checklist)

## Rollback

1. Restore backup YAML over `packages/kitchen_auto_climate.yaml`
2. **Check configuration**
3. Restart HA (safest) or reload automations/scripts/template
4. Optional: remove orphaned helpers from UI (only if they cause issues; leaving them is harmless)

New helpers left in place after rollback are inert if not referenced.

## Min-cycle behaviour (scenario 1 — corrected)

**Heat → Idle → Heat within five minutes (shutdown not yet sent):**

1. Idle schedules **defer stop** only (`climate.turn_off` is **not** called; `last_power_off` stays unset).
2. If heating resumes (controller `maintain`/`boost`), `shouldCancelSupersededDefer` clears the timer and `kitchen_ac_deferred_action`.
3. Physical Sensibo **stays in heat** — no defer start, because `actual_mode` was never `off`.

**Defer start** applies only after a real shutdown (`turn_off` issued, `last_power_off` recorded, `actual_mode == off`).

**HA restart** (`timer.kitchen_ac_min_cycle_hold` with `restore: false`): persisted `input_datetime.kitchen_ac_last_power_on/off` drive `remain = 300 − seconds_since_*` when `script.kitchen_actuator_apply` or startup `kitchen_actuator_resume_deferred` runs — the timer is rescheduled, not skipped or executed early.

Regression tests: `test/kitchen-climate-actuator.test.ts` → describe **heat → idle → heat within min-cycle**.

## Live verification checklist

- [ ] `climate.kitchen_auto_climate` on; controller reaches maintain/boost as expected
- [ ] **Fan automatic off** while heating: HVAC stays on; only fan staging manual
- [ ] Manual fan high → medium: `sensor.kitchen_effective_fan_mode` tracks **physical**; `fan_confirmed` false until Sensibo matches
- [ ] Boost 30m timer + high fan; cancel boost restores
- [ ] Dry cycle only via switch/script; does not auto-start
- [ ] Idle with min-cycle active: **defer stop** only (AC still heating); resume maintain before timer → AC **unchanged**, deferred cleared
- [ ] Idle through full defer timer: then physical off; logs show `defer_shutdown` / timer finish → apply
- [ ] Virtual climate **Off** during deferred stop: immediate physical off (no defer)
- [ ] Logs: `KITCHEN_CLIMATE_DEBUG session=16f286` without rapid alternating on/off
- [ ] Sensibo unavailable: log `skip_unavailable`; no command storm; recovery after available + state change

## Production failure follow-up (2026-10-23)

### Confirmed causes (evidence-based)

| Symptom | Cause | Evidence |
|--------|--------|----------|
| Fan button ineffective | Card sets virtual `climate.kitchen_auto_climate` to `fan_only`; package actuator only mapped heat/cool/dry/off → physical idle/`turn_off` or heat/cool, never Sensibo `fan`/`fan_only`. | `src/services.ts` `buildFanOnlyCall`; baseline `desired_mode` had no `fan_only` branch; card `operatingState === "fan"` reads virtual HVAC only. |
| Repeated beeps | Actuator issued multi-step sequences (HVAC + temp + **2× fan retry** with 6s delay) on every non-converged run; **mismatch** automations re-fired every 15–45s; virtual `fan_only` vs physical heat/off fight increased churn. | `script.kitchen_actuator_apply` `repeat` block; `kitchen_auto_climate_actuator` template mismatch triggers; no early **converged** stop. |

### Fixes in this package revision

- **Fan only:** State controller holds `idle` during virtual `fan_only`; actuator evaluates virtual `fan_only` **before** controller `maintain`/`boost` so physical fan is not held on heat/cool; maps to first supported physical `fan` / `fan_only` HVAC mode (fallback `fan`) and applies fan speed from `kitchen_fan_override`; fan-only does not use compressor min-cycle defer on start.
- **Command storm:** Convergence guard with **native Jinja booleans** (`{% set fan_ok = false %}`); manual fan requires **exact** physical speed; **single** fan command per run; `script.kitchen_ac_record_physical_command` on every physical service; mismatch reconcile **throttled** (≥25s).
- **Observability:** `sensor.kitchen_ac_actuator_diagnostics`, `input_number.kitchen_ac_command_count`, `kitchen_ac_reconcile_attempts`, `input_text.kitchen_ac_last_command`, `input_datetime.kitchen_ac_last_apply`, structured `cid=` logs.
- **Card:** Fan slider no longer read-only in Auto; selecting a speed turns off `kitchen_fan_automatic` then sets override.

### Narrow deploy (operator)

1. Backup live `packages/kitchen_auto_climate.yaml`.
2. Copy repo package; **Check configuration**.
3. **Restart HA** (new helpers: `input_text`, counters, `kitchen_ac_last_apply`).
4. Hard-refresh Lovelace; HACS-update card if using fan-slider change.
5. Verify: `sensor.kitchen_ac_actuator_diagnostics` → `fan_only_supported`; fan button; `kitchen_ac_command_count` stable when idle.
6. **Traces:** Automations → `Kitchen Auto Climate: Apply physical state` → enable trace; filter logs `KITCHEN_CLIMATE_DEBUG` / `cid=`.

### Rollback

Restore `.bak` YAML, check config, restart. New helpers can remain (unused).

## Residual risks (accepted)

- **In-flight API commands** cannot be recalled; a newer intent aborts the *script* but Sensibo may still apply an older HTTP command. Reconciliation relies on mismatch triggers + a fresh apply run.
- **Min-cycle timestamps** are set when automation *sends* power commands, not when Sensibo confirms compressor state.
- **Live package drift** unknown until operator diff is performed.
