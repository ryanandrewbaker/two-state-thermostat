# Family Room package — add shutoff timer (v0.7) to your simplified YAML

Your pasted package already has Boost, Dry, and the Lovelace card. **HACS only updates the card**; the timer needs these **helpers + scripts + automations** in the same `family_room` package file on Home Assistant.

Keep everything you already have. Make **six edits** (or use the all-in-one repo package — see bottom).

## 1. Header comment (optional)

After the **MANUAL DRY CYCLE** paragraph, add:

```text
# MANUAL SHUTOFF TIMER (Two State Thermostat v0.7+)
#   Card calls script.family_room_climate_shutoff_confirm / cancel.
#   Authoritative expiry: input_datetime + input_number epoch; timer mirrors duration.
#   Expiry sets virtual climate off and cancels dry; powering off cancels the timer.
```

## 2. `timer:` — add shutoff timer

Under `family_room_climate_boost`, add:

```yaml
  family_room_climate_shutoff:
    name: Family Room Climate Shutoff
    duration: "00:05:00"
    restore: true
```

## 3. New top-level `input_datetime:` (if you do not have one)

Place **before** `input_number:`:

```yaml
input_datetime:
  family_room_climate_shutoff_expires:
    name: Family Room Climate Shutoff Expires
    has_date: true
    has_time: true
```

If you already have `input_datetime:` for other helpers, only add the `family_room_climate_shutoff_expires` key inside it.

## 4. `input_number:` — epoch helper

After `family_room_saved_target_high`, add:

```yaml
  family_room_climate_shutoff_expires_epoch:
    name: Family Room Climate Shutoff Expires Epoch
    min: 0
    max: 9999999999
    step: 1
    mode: box
```

## 5. `script:` — shutoff block

After `family_room_climate_cancel_boost`, paste the four scripts from:

`homeassistant/packages/family_room_auto_climate.yaml`

Search for `family_room_climate_shutoff_lifecycle:` through `family_room_climate_shutoff_execute:` (inclusive).

## 6. `automation:` — three automations

After `family_room_auto_climate_startup_guard`, add:

- `family_room_climate_shutoff_expiry`
- `family_room_climate_shutoff_cancel_on_off`
- `family_room_climate_shutoff_startup_reconcile`

Same three blocks are in `homeassistant/packages/family_room_auto_climate.yaml` (search `family_room_climate_shutoff_expiry`).

## Deploy

1. **Check configuration**
2. **Restart Home Assistant** (new `input_datetime` / `input_number` / `timer` entities)
3. HACS → Two State Thermostat **v0.7.2+**, hard-refresh browser
4. States: confirm `script.family_room_climate_shutoff_confirm` and `input_datetime.family_room_climate_shutoff_expires` exist; timer icon on the card should enable

## Alternative: full repo package

`homeassistant/packages/family_room_auto_climate.yaml` (v0.7.2) includes shutoff **and** the newer Kitchen-style actuator (`family_room_actuator_apply`, min-cycle, etc.). It is **not** the same as your simplified inline actuator YAML — only use it if you intend to migrate to that stack.