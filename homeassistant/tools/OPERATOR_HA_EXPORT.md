# Operator: live Home Assistant climate export

Read-only. No restart, no deploy, no automation changes.

**Requirements on the HA host:** `bash`, `curl`, `jq`, `grep`, `find`.

**Live runtime states** (climate modes, automation on/off) require authenticated read access to the **Home Assistant Core REST API** (`GET /api/states`). The script never prints or writes your token.

## Provide API access (pick one)

### A — Supervisor add-on (preferred on HA OS)

Run the script from an add-on shell that exposes **`SUPERVISOR_TOKEN`** (many official/community add-ons do). The script calls `http://supervisor/core/api/states` with that token internally.

### B — Long-lived access token

1. **Settings → People →** your user → **Security** → create a **Long-Lived Access Token**.
2. In the same terminal session (token is **not** saved into the report):

```bash
export HA_ACCESS_TOKEN='paste-token-here'
```

Optional if the default URL fails:

```bash
export HA_API_URL='http://127.0.0.1:8123'
```

## Home Assistant OS — run export

### Terminal & SSH add-on

```bash
cd /config
curl -fsSL "https://raw.githubusercontent.com/ryanandrewbaker/two-state-thermostat/main/homeassistant/tools/export-climate-audit.sh" \
  -o /tmp/export-climate-audit.sh
chmod +x /tmp/export-climate-audit.sh
# If needed: export HA_ACCESS_TOKEN='...'
CONFIG=/config /tmp/export-climate-audit.sh
```

### Copy script via File Editor

```bash
chmod +x /config/climate-audit-export.sh
export HA_ACCESS_TOKEN='...'   # if SUPERVISOR_TOKEN is not available
CONFIG=/config /config/climate-audit-export.sh
```

## Expected output

| File | Location |
|------|----------|
| **Primary report** | `/config/climate-audit-export-YYYYMMDD-HHMMSS.txt` |
| **Optional archive** | `/config/climate-audit-export-YYYYMMDD-HHMMSS.tar.gz` |

Check the report header:

- `audit_status: COMPLETE` only when live Core API states were retrieved.
- `audit_status: INCOMPLETE` if runtime states are missing — **do not treat the inventory as authoritative** until you fix API access.

The script stderr line repeats `audit_status` and `live_runtime_states`.

## Download to your Mac

**Samba / File Editor:** download from `/config`.

```bash
scp root@homeassistant.local:/config/climate-audit-export-*.txt ~/Downloads/
```

## Safe manual fallback (no script)

From `/config` only — **do not** grep all of `.storage`:

```bash
ls -la /config/packages/
grep -rilE 'dual_smart_thermostat|_auto_climate' /config/packages/
grep -rnE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off|turn_on)' \
  /config/packages/ /config/automations.yaml /config/scripts.yaml 2>/dev/null
jq -r '.data.entities[] | select(.entity_id|startswith("climate.")) | [.entity_id,.disabled_by] | @tsv' \
  /config/.storage/core.entity_registry
curl -sS -H "Authorization: Bearer $HA_ACCESS_TOKEN" http://127.0.0.1:8123/api/states \
  | jq -r '.[] | select(.entity_id|test("kitchen|family|olivia|alice|bedroom";"i")) | [.entity_id,.state] | @tsv'
```

(Redact any secrets before sharing.)

## What the export still cannot discover

- Room ownership without recognizable entity_id names (keyword filter only).
- Automation traces, logbook, and history.
- `secrets.yaml` and credential stores (intentionally not read).
- Whether on-disk packages match this git repo (manual diff).
- Blueprint-only automations unless their actions appear in YAML or UI storage files.
