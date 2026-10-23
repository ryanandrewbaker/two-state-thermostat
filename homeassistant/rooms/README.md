# Room configuration (entity audit gate)

Packages are **only generated** when `audit_status` is `confirmed` and `generate_package` is `true`.

## Confirming entities on Home Assistant

Run on the HA host (or use the export script in `tools/export-climate-audit.sh`):

```bash
# Example: dump climate-related entities
ha states list | grep -iE 'climate\.|auto_climate|_ac'
grep -r 'dual_smart_thermostat' /config/packages/
```

Paste results into the room JSON fields, then:

```bash
npm run generate:climate-packages
```

## Control temperature source types

| `type` | JSON fields | Jinja |
|--------|-------------|--------|
| `entity_state` | `entity`, `label` | `states('entity')` |
| `climate_attribute` | `entity`, `attribute`, `label` | `state_attr('entity', 'attribute')` |

`calculation`: `equal_average` (default) averages all numeric sources.
