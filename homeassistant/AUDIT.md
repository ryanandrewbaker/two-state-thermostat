# Whole-house climate entity audit (mandatory)

**Audit date:** 2026-10-23  
**Home Assistant live access:** **None** (`/config` not mounted; no `ha` CLI; no API token in this environment)

Until `homeassistant/tools/export-climate-audit.sh` output (or equivalent) is attached, **Olivia, Alice, and Main bedroom cannot be confirmed** and **must not be deployed** from generated packages.

**Operator procedure:** `homeassistant/tools/OPERATOR_HA_EXPORT.md`

---

## Access summary

| Source | Available? | What it provides |
|--------|------------|------------------|
| Repo `kitchen_auto_climate.yaml` | Yes | Kitchen virtual/physical IDs, control-temp formula, actuator v0.6.5+ |
| Repo `family_room_auto_climate.yaml` | Yes (generated) | Family Room IDs from **partial** audit only |
| Operator statement | Yes | Family Room: `sensor.familyroom_temperature_couch_temperature` + `climate.family_room_ac` `current_temperature` |
| HA entity registry / states | **No** | hvac_modes, fan_modes, Olivia/Alice/Main bedroom IDs |
| HA packages / automations on disk | **No** | Kitchen legacy automation resolved on HA (see below) |
| Lovelace `.storage` | **No** | Per-dashboard card YAML |

---

## Room matrix (all five rooms)

### 1. Kitchen

| Field | Value | Verification |
|-------|--------|--------------|
| Virtual thermostat | `climate.kitchen_auto_climate` | Repo package |
| Physical AC/Sensibo | `climate.kitchen_ac` | Repo package |
| Primary temperature | `sensor.livingroom_soil_temperature` | Repo package |
| Secondary temperature | `sensor.kitchen_temperature_feels_like` | Repo package |
| Control temperature | Equal average of primary + secondary → `sensor.kitchen_control_temperature` | Repo package |
| Humidity | `state_attr('climate.kitchen_ac', 'current_humidity')` → `sensor.kitchen_humidity` | Repo package |
| Physical HVAC modes | **Unverified live** | Needs HA state |
| Physical fan speeds | **Unverified live** | Needs HA state |
| Fan automatic | `input_boolean.kitchen_fan_automatic` | Repo |
| Fan override | `input_select.kitchen_fan_override` | Repo |
| Boost | `script.kitchen_climate_boost`, `timer.kitchen_climate_boost`, `input_boolean.kitchen_climate_boost` | Repo |
| Dry | `switch.kitchen_dry_mode`, `script.kitchen_dry_cycle` | Repo |
| Min-cycle | `timer.kitchen_ac_min_cycle_hold`, deferred actions, v0.6.5 actuator | Repo |
| Dashboard card | **Unverified** | Needs Lovelace export |
| Physical command writers | Package `script.kitchen_actuator_apply` (intended sole writer) | Repo |
| Competing automations | **`Kitchen AC Temperature Control`** — **disabled on production (2026-10-23)**; continuous beeping **stopped** | Operator confirmed |
| Package in repo | `packages/kitchen_auto_climate.yaml` (source) | Confirmed |
| Deployment readiness | **Improved** — sole writer should be package actuator; confirm live package ≥ v0.6.5 and run export for other rooms | Kitchen legacy conflict resolved on HA |

### 2. Family Room

| Field | Value | Verification |
|-------|--------|--------------|
| Virtual thermostat | `climate.family_room_auto_climate` | Card tests / README; **live unverified** |
| Physical AC/Sensibo | `climate.family_room_ac` | Card tests; **live unverified** |
| Primary temperature | `sensor.familyroom_temperature_couch_temperature` | **Operator confirmed** |
| Secondary temperature | `state_attr('climate.family_room_ac', 'current_temperature')` | **Operator confirmed** |
| Control temperature | Equal average → `sensor.family_room_control_temperature` | Regenerated in repo |
| Humidity | `state_attr('climate.family_room_ac', 'current_humidity')` | Same pattern as Kitchen (inherited template) |
| Physical HVAC modes | **Unverified live** | Needs HA state |
| Physical fan speeds | **Unverified live** | Needs HA state |
| Fan automatic | `input_boolean.family_room_fan_automatic` | Naming convention / tests |
| Fan override | `input_select.family_room_fan_override` | Naming convention / tests |
| Boost / Dry / min-cycle | `family_room_*` parallels (generated package) | Repo generated |
| Dashboard card | **Unverified** | Needs Lovelace export |
| Physical command writers | Intended: `script.family_room_actuator_apply` only | Generated package |
| Competing automations | **Unknown** | Grep on HA required |
| Package in repo | `packages/family_room_auto_climate.yaml` | Regenerated with audited sensors |
| Deployment readiness | **Not ready** — confirm entity IDs on HA; diff against **deployed** YAML; verify no duplicate writers | **Do not deploy** until live audit |

### 3. Olivia's room

| Field | Value |
|-------|--------|
| All entities | **Unknown — blocked** |
| `homeassistant/rooms/olivia.json` | `audit_status: blocked`, `generate_package: false` |
| Package | **None** (by design) |
| Deployment readiness | **Blocked** until HA export fills `rooms/olivia.json` |

### 4. Alice's room

| Field | Value |
|-------|--------|
| All entities | **Unknown — blocked** |
| `homeassistant/rooms/alice.json` | `audit_status: blocked`, `generate_package: false` |
| Package | **None** |
| Deployment readiness | **Blocked** |

### 5. Main bedroom

| Field | Value |
|-------|--------|
| All entities | **Unknown — blocked** |
| Note | `climate.bedroom_auto_climate` appears in **card docs/tests only** — not confirmed as this home's main bedroom |
| `homeassistant/rooms/main_bedroom.json` | `audit_status: blocked` |
| Package | **None** |
| Deployment readiness | **Blocked** |

---

## Generator gate (fix applied)

- Room JSON must have `audit_status: "confirmed"` and `generate_package: true`.
- `control_temperature.sources` supports `entity_state` and `climate_attribute` (no placeholder sensors).
- Olivia / Alice / Main bedroom are **not generated**.
- Family Room regenerated from operator-confirmed sensors only.

```bash
npm run generate:climate-packages
```

---

## Required before any deployment recommendation

1. Run `homeassistant/tools/export-climate-audit.sh` on HA; attach output.
2. For each room, confirm virtual + physical + sensors match `homeassistant/rooms/*.json`.
3. Record `hvac_modes` and `fan_modes` for each physical climate.
4. List competing automations per room (Kitchen: **Kitchen AC Temperature Control** already **disabled** on HA — verify it stays off).
5. Per-room live tests: Fan Only, manual fan, Boost, Dry, min-cycle, command count stable.

**No HA configuration changes, package deploy, automation disable, or restart were performed in this audit.**
