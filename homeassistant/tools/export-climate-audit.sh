#!/usr/bin/env bash
# Run ON THE HOME ASSISTANT HOST (or wherever /config is mounted).
# Produces a JSON-friendly text report for whole-house climate audit.
# Does not modify configuration.

set -euo pipefail
OUT="${1:-./climate-audit-export.txt}"
CONFIG="${CONFIG:-/config}"

{
  echo "# Climate audit export $(date -Iseconds)"
  echo
  echo "## Packages (dual_smart_thermostat / auto_climate)"
  grep -rilE 'dual_smart_thermostat|_auto_climate' "$CONFIG/packages" 2>/dev/null || true
  echo
  echo "## Automations/scripts targeting climate.set_* or climate.turn_off"
  grep -rnE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)' \
    "$CONFIG/packages" "$CONFIG/automations.yaml" "$CONFIG/scripts.yaml" 2>/dev/null || true
  echo
  echo "## Lovelace two-state-thermostat cards"
  grep -r 'custom:two-state-thermostat' "$CONFIG/.storage" 2>/dev/null || true
  echo
  echo "## Entity registry (climate + auto_climate + *_ac)"
  if command -v ha >/dev/null; then
    ha states list 2>/dev/null | grep -iE '^climate\.' || true
  else
    echo "(ha CLI not available — export entity registry from UI)"
  fi
} > "$OUT"

echo "Wrote $OUT"
