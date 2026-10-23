# Operator: live Home Assistant climate export

Read-only. No restart, no deploy, no automation changes.

## Home Assistant OS (recommended)

### Option A — Terminal & SSH add-on (or SSH to port 22)

1. Open **Settings → Add-ons → Terminal & SSH** (or your SSH add-on).
2. Open a web terminal or `ssh user@homeassistant.local`.
3. The config directory is **`/config`** inside the container/session.

```bash
cd /config
curl -fsSL "https://raw.githubusercontent.com/ryanandrewbaker/two-state-thermostat/main/homeassistant/tools/export-climate-audit.sh" \
  -o /tmp/export-climate-audit.sh
chmod +x /tmp/export-climate-audit.sh
CONFIG=/config /tmp/export-climate-audit.sh
```

### Option B — Studio Code Server / File Editor

1. Copy `homeassistant/tools/export-climate-audit.sh` from this repo into `/config/` (e.g. `climate-audit-export.sh`).
2. **Settings → Add-ons → Terminal** (or SSH):

```bash
chmod +x /config/climate-audit-export.sh
CONFIG=/config /config/climate-audit-export.sh
```

### Option C — `ha` CLI from supervisor (if `curl` unavailable)

From a shell where `ha` works and `/config` is readable:

```bash
CONFIG=/config bash /config/climate-audit-export.sh /config/climate-audit-export-$(date +%Y%m%d-%H%M%S).txt
```

## Expected output files

| File | Location |
|------|----------|
| **Primary report** | `/config/climate-audit-export-YYYYMMDD-HHMMSS.txt` |
| **Optional archive** | `/config/climate-audit-export-YYYYMMDD-HHMMSS.tar.gz` (same timestamp) |

Attach the **`.txt`** or **`.tar.gz`** to your next audit chat.

## Download from HA to your Mac

**Samba / File Editor:** download the file from `/config`.

**SCP (if enabled):**

```bash
scp root@homeassistant.local:/config/climate-audit-export-*.txt ~/Downloads/
```

## Safe alternative (no script)

If the script cannot run, paste outputs of these commands from `/config`:

```bash
ls -la /config/packages/
grep -rilE 'dual_smart_thermostat|_auto_climate' /config/packages/
grep -rnE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)' /config/packages/ /config/automations.yaml 2>/dev/null
grep -r 'custom:two-state-thermostat' /config/.storage/ 2>/dev/null | head -100
ha states list | grep -iE 'climate\.|kitchen|family|olivia|alice|bedroom'
```

(Redact any tokens before sharing.)

## What the export still cannot discover

- Exact Lovelace dashboard layout without `.storage` access
- Disabled automation **traces** (only `disabled_by` in entity registry when `jq` is available)
- Room labels unless entity IDs contain recognizable names
- Whether deployed package YAML matches git (diff must be done manually)
