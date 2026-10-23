#!/usr/bin/env bash
# Read-only Home Assistant climate inventory for whole-house audit.
# Writes a single report file (and optional .tar.gz wrapper). Does not modify /config.
#
# Usage:
#   CONFIG=/config ./export-climate-audit.sh [/path/to/climate-audit-export-YYYYMMDD-HHMMSS.txt]
#
# Requires: bash, grep, find. Optional: jq, ha (Home Assistant CLI).

set -euo pipefail

CONFIG="${CONFIG:-/config}"
TS="$(date +%Y%m%d-%H%M%S)"
DEFAULT_OUT="${CONFIG}/climate-audit-export-${TS}.txt"
OUT="${1:-$DEFAULT_OUT}"
ROOM_RE='kitchen|family_room|familyroom|olivia|alice|bedroom|main_bedroom'

# Only allow writing the report (and archive derived from it).
case "$OUT" in
  /*|./*|../*) ;;
  *) OUT="./$OUT" ;;
esac

redact_stream() {
  sed -E \
    -e 's/((api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret|authorization|bearer)[[:space:]]*[:=][[:space:]]*)[^[:space:]"'\'']+/\1REDACTED/Ig' \
    -e 's/(long[-_ ]?lived[-_ ]?access[-_ ]?token[^[:space:]]*)/REDACTED/Ig' \
    -e 's/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/REDACTED_JWT/g'
}

section() {
  echo
  echo "================================================================================"
  echo "## $1"
  echo "================================================================================"
}

have_jq() { command -v jq >/dev/null 2>&1; }
have_ha() { command -v ha >/dev/null 2>&1; }

{
  echo "# Home Assistant climate audit export"
  echo "# generated: $(date -Iseconds)"
  echo "# config root: ${CONFIG}"
  echo "# read-only: this script does not modify Home Assistant configuration"
  echo

  section "Configuration includes (packages)"
  if [[ -f "${CONFIG}/configuration.yaml" ]]; then
    grep -nE '^\s*packages:|!include|homeassistant:' "${CONFIG}/configuration.yaml" 2>/dev/null | redact_stream || true
  else
    echo "(configuration.yaml not found at ${CONFIG})"
  fi

  section "Package filenames under ${CONFIG}/packages"
  if [[ -d "${CONFIG}/packages" ]]; then
    find "${CONFIG}/packages" -maxdepth 1 -type f \( -name '*.yaml' -o -name '*.yml' \) 2>/dev/null | sort || true
    echo
    echo "--- dual_smart_thermostat / auto_climate references ---"
    grep -rilE 'dual_smart_thermostat|_auto_climate' "${CONFIG}/packages" 2>/dev/null | sort || true
  else
    echo "(no packages directory)"
  fi

  section "YAML automations and scripts (filesystem)"
  for f in "${CONFIG}/automations.yaml" "${CONFIG}/scripts.yaml" "${CONFIG}/blueprints"; do
    if [[ -e "$f" ]]; then
      echo "### $f"
      grep -rnE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)' "$f" 2>/dev/null | redact_stream || true
    fi
  done
  if [[ -d "${CONFIG}/packages" ]]; then
    echo "### packages/ (physical climate service calls)"
    grep -rnE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)' "${CONFIG}/packages" 2>/dev/null | redact_stream || true
  fi

  section "Lovelace: custom:two-state-thermostat"
  if [[ -d "${CONFIG}/.storage" ]]; then
    grep -r 'custom:two-state-thermostat' "${CONFIG}/.storage" 2>/dev/null | redact_stream | head -500 || true
  else
    echo "(no .storage directory)"
  fi

  section "Entity registry — climate entities"
  ER="${CONFIG}/.storage/core.entity_registry"
  if [[ -f "$ER" ]] && have_jq; then
    jq -r '
      .data.entities[]
      | select(.entity_id | startswith("climate."))
      | [.entity_id, (.disabled_by // "enabled"), (.platform // ""), (.original_name // "")] | @tsv
    ' "$ER" 2>/dev/null | sort || true
  elif [[ -f "$ER" ]]; then
    grep -o '"entity_id": "climate\.[^"]*"' "$ER" 2>/dev/null | sort -u || true
    echo "(install jq for disabled_by and platform columns)"
  else
    echo "(entity registry not found)"
  fi

  section "Entity registry — room-related helpers (five-room keyword filter)"
  if [[ -f "$ER" ]] && have_jq; then
    jq -r --arg re "$ROOM_RE" '
      .data.entities[]
      | select(.entity_id | test($re;"i"))
      | select(
          .entity_id | test("^(climate|sensor|input_|script|timer|switch|fan)\\.")
        )
      | [.entity_id, (.disabled_by // "enabled")] | @tsv
    ' "$ER" 2>/dev/null | sort || true
  elif have_ha; then
    ha states list 2>/dev/null | grep -iE "$ROOM_RE" | redact_stream || true
  else
    echo "(need jq or ha CLI)"
  fi

  section "Automations — registry entries (UI and YAML)"
  if [[ -f "$ER" ]] && have_jq; then
    jq -r '
      .data.entities[]
      | select(.entity_id | startswith("automation."))
      | [.entity_id, (.disabled_by // "enabled"), (.original_name // "")] | @tsv
    ' "$ER" 2>/dev/null | sort || true
  fi
  if [[ -d "${CONFIG}/.storage" ]]; then
    echo "--- automation config snippets in .storage (climate actions) ---"
    grep -rE 'climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off)|Kitchen AC Temperature' \
      "${CONFIG}/.storage" 2>/dev/null | redact_stream | head -200 || true
  fi

  section "Climate states — hvac_modes, fan_modes, temperatures (ha CLI)"
  if have_ha; then
    while IFS= read -r line; do
      ent="${line%% *}"
      [[ "$ent" == climate.* ]] || continue
      echo "### ${ent}"
      ha state get "$ent" 2>/dev/null | redact_stream || true
    done < <(ha states list 2>/dev/null | awk '{print $1}' | grep '^climate\.' | sort)
  else
    echo "(ha CLI not available — use Terminal & SSH add-on or 'ha' from supervisor)"
  fi

  section "Room keyword state dump (temperature / humidity sensors)"
  if have_ha; then
    ha states list 2>/dev/null | grep -iE "$ROOM_RE" | while read -r line; do
      ent="${line%% *}"
      echo "### ${ent}"
      ha state get "$ent" 2>/dev/null | redact_stream || true
    done
  fi

  section "Export limitations"
  cat <<'EOF'
- Cannot infer room ownership without your naming; map entities to Kitchen, Family Room, Olivia, Alice, Main bedroom manually.
- UI automation traces and history are not exported.
- Secrets in secrets.yaml are not read; tokens in .storage may appear—redaction is best-effort.
- Attach this file (or the .tar.gz) to continue the audit in ChatGPT/Cursor.
EOF

} | redact_stream > "$OUT"

ARCHIVE="${OUT%.txt}.tar.gz"
if command -v tar >/dev/null 2>&1; then
  tar -czf "$ARCHIVE" -C "$(dirname "$OUT")" "$(basename "$OUT")" 2>/dev/null || true
  echo "Wrote report: $OUT"
  echo "Wrote archive: $ARCHIVE"
else
  echo "Wrote report: $OUT"
fi
