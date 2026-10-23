# Whole-house Two State Thermostat — audit (2026-10-23)

This document inventories **what this git repo can prove** versus what **requires live Home Assistant** access.

## 1. Installation discovery

### In repo (inspectable now)

| Room | Virtual climate | Physical (configured) | Package file | Card example |
|------|-----------------|----------------------|--------------|--------------|
| **Kitchen** | `climate.kitchen_auto_climate` | `climate.kitchen_ac` | `packages/kitchen_auto_climate.yaml` (source) | `homeassistant/README.md` |
| **Family Room** | `climate.family_room_auto_climate` | `climate.family_room_ac` | `packages/family_room_auto_climate.yaml` (**generated**) | `README.md`, tests |
| **Bedroom** | `climate.bedroom_auto_climate` (documented only) | *not in repo* | *none* | `README.md` Dry example |

Room metadata: `homeassistant/rooms/*.json`. Regenerate Family Room (and future rooms) with:

```bash
npm run generate:climate-packages
```

### Requires live HA (not available from this workspace)

Run on the HA host:

```bash
# Packages
ls -la /config/packages/
grep -ril 'dual_smart_thermostat\|auto_climate' /config/packages/ /config/automations.yaml /config/configuration.yaml 2>/dev/null

# Card instances (storage-mode Lovelace)
grep -r 'custom:two-state-thermostat' /config/.storage/ 2>/dev/null

# Every writer to physical climates
grep -rE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)' /config/ \
  --include='*.yaml' --include='*.yml' | grep -v '^#'

# Known legacy competitor (Kitchen)
grep -ri 'Kitchen AC Temperature Control' /config/
```

Record `hvac_modes` and `fan_modes` from **Developer Tools → States** for each `climate.*_ac` entity.

## 2. Physical command sources & ownership

**Intended model:** one authoritative package actuator per physical split (`script.<room>_actuator_apply` + automation `<Room> Auto Climate: Apply physical state`). The Lovelace card only calls the **virtual** climate and helpers/scripts.

### Confirmed competing control (operator-reported)

| Automation | Risk | Action |
|------------|------|--------|
| **Kitchen AC Temperature Control** | Legacy automation writing `climate.kitchen_ac` (temperature/HVAC) in parallel with `kitchen_actuator_apply` → repeated Sensibo beeps | **Disable or delete in HA UI** after Kitchen v0.6.5+ package is active. Do not remove from this repo (not present here). |

### Audit checklist per physical entity

For each `climate.<room>_ac`:

1. List automations/scripts whose actions target that entity (grep above).
2. Mark each as **authoritative**, **legacy (disable)**, or **read-only** (e.g. notifications).
3. Enable **automation trace** on the room actuator automation.

See `homeassistant/COMPETING_CONTROLS.md`.

## 3. Fan Only consistency (Kitchen v0.6.5 reference)

Applied in **both** `kitchen_auto_climate.yaml` and generated `family_room_auto_climate.yaml`:

- Virtual `fan_only` → state controller `idle` (no heat/cool bands).
- Actuator maps to first supported physical `fan` / `fan_only` HVAC mode.
- Native Jinja booleans for convergence (`{% set fan_ok %}`), not string `true`/`false`.
- Manual fan speeds require **exact** physical match; `auto` selection allows fallback speeds.
- `script.<room>_ac_record_physical_command` before **every** physical `climate.*` service.
- Diagnostics: `sensor.<room>_ac_actuator_diagnostics` (`fan_only_supported`, command count, last command).

## 4. Code deduplication (no big-bang migration)

| Layer | Approach |
|-------|----------|
| **Shared behaviour** | TypeScript: `kitchen-climate-actuator.ts`, `kitchen-climate-yaml-templates.ts`, `kitchen-climate-state-machine.ts` + Vitest |
| **Per-room HA YAML** | `kitchen_auto_climate.yaml` = source; `scripts/generate-climate-packages.mjs` + `homeassistant/rooms/<room>.json` → other packages |
| **Future** | Add `bedroom.json` + regenerate; optional HA blueprint later — not required for Family Room fix |

## 5. Room matrix

| Room | Config inspected | Defects found | Fixes in repo | Fan HVAC support | Conflicting automations | Deploy status | Live tests |
|------|------------------|---------------|---------------|------------------|-------------------------|---------------|------------|
| **Kitchen** | Repo package v0.6.5+ | Legacy `Kitchen AC Temperature Control` (live); old fan_only gap (fixed in repo) | `kitchen_auto_climate.yaml` | Confirm on `climate.kitchen_ac` | **Disable legacy automation on HA** | Operator: v0.6.5+ on HA (verify) | Fan only, manual fan, idle beeps, `kitchen_ac_command_count` stable |
| **Family Room** | Repo generated package; tests use card entities | Deployed HA YAML **old** (no fan_only path); same class of bug as pre-fix Kitchen | `family_room_auto_climate.yaml` generated | Confirm on `climate.family_room_ac` | **Unknown — run live grep** | **Not deployed** (repo only) | Same checklist as Kitchen after deploy |
| **Bedroom** | README only | Unknown | None | Unknown | Unknown | Unknown | N/A until package exists |

## 6. Validation

```bash
npm test
ruby -ryaml -e "Dir['homeassistant/packages/*_auto_climate.yaml'].each { |f| YAML.load_file(f) }"
npm run generate:climate-packages   # after editing room JSON
```

**Do not restart Home Assistant** without explicit approval.
