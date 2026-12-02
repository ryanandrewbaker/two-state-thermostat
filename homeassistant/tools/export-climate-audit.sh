#!/usr/bin/env bash
# Read-only Home Assistant climate inventory for whole-house audit.
# Writes a single report file (and optional .tar.gz wrapper). Does not modify /config.
#
# Usage:
#   CONFIG=/config ./export-climate-audit.sh [/path/to/climate-audit-export-YYYYMMDD-HHMMSS.txt]
#
# Live runtime states (required for a COMPLETE audit):
#   - HA OS add-on with SUPERVISOR_TOKEN → Core API via supervisor proxy, or
#   - HA_ACCESS_TOKEN set to a long-lived access token (never printed or written to the report)
#
# Requires: bash, curl, jq, grep, find.

set -uo pipefail

CONFIG="${CONFIG:-/config}"
TS="$(date +%Y%m%d-%H%M%S)"
DEFAULT_OUT="${CONFIG}/climate-audit-export-${TS}.txt"
OUT="${1:-$DEFAULT_OUT}"
ROOM_RE='kitchen|family_room|familyroom|olivia|alice|bedroom|main_bedroom'
CLIMATE_SVC_RE='climate\.(set_hvac_mode|set_temperature|set_fan_mode|turn_off|turn_on)'

case "$OUT" in
  /*|./*|../*) ;;
  *) OUT="./$OUT" ;;
esac

STATES_TMP=""
LIVE_STATES=0
AUDIT_STATUS="INCOMPLETE"
MISSING=()

cleanup() {
  [[ -n "$STATES_TMP" && -f "$STATES_TMP" ]] && rm -f "$STATES_TMP"
  [[ -n "$EMPTY_AUTO_TMP" && -f "$EMPTY_AUTO_TMP" ]] && rm -f "$EMPTY_AUTO_TMP"
  [[ -n "$EMPTY_AREAS_TMP" && -f "$EMPTY_AREAS_TMP" ]] && rm -f "$EMPTY_AREAS_TMP"
  [[ -n "$EMPTY_RESTORE_TMP" && -f "$EMPTY_RESTORE_TMP" ]] && rm -f "$EMPTY_RESTORE_TMP"
}
trap cleanup EXIT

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

note_missing() {
  MISSING+=("$1")
}

have_jq() { command -v jq >/dev/null 2>&1; }
have_curl() { command -v curl >/dev/null 2>&1; }

storage_file() {
  local f
  for f in "$@"; do
    if [[ -f "${CONFIG}/.storage/${f}" ]]; then
      echo "${CONFIG}/.storage/${f}"
      return 0
    fi
  done
  return 1
}

EMPTY_AUTO_TMP=""
EMPTY_AREAS_TMP=""
EMPTY_RESTORE_TMP=""
empty_json_automations() {
  if [[ -z "$EMPTY_AUTO_TMP" ]]; then
    EMPTY_AUTO_TMP="$(mktemp)"
    echo '{"data":{"automations":[]}}' > "$EMPTY_AUTO_TMP"
  fi
  echo "$EMPTY_AUTO_TMP"
}
empty_json_areas_devices() {
  if [[ -z "$EMPTY_AREAS_TMP" ]]; then
    EMPTY_AREAS_TMP="$(mktemp)"
    echo '{"data":{"areas":[],"devices":[]}}' > "$EMPTY_AREAS_TMP"
  fi
  echo "$EMPTY_AREAS_TMP"
}
empty_json_restore() {
  if [[ -z "$EMPTY_RESTORE_TMP" ]]; then
    EMPTY_RESTORE_TMP="$(mktemp)"
    echo '{"data":[]}' > "$EMPTY_RESTORE_TMP"
  fi
  echo "$EMPTY_RESTORE_TMP"
}

fetch_live_states() {
  if ! have_curl || ! have_jq; then
    note_missing "curl and jq required for live Core API states"
    return 1
  fi

  local tmp http_code base
  tmp="$(mktemp)"
  http_code="000"

  if [[ -n "${SUPERVISOR_TOKEN:-}" ]]; then
    local sup="${SUPERVISOR_HOST:-http://supervisor}"
    http_code="$(curl -sS -o "$tmp" -w "%{http_code}" \
      -H "Authorization: Bearer ${SUPERVISOR_TOKEN}" \
      "${sup}/core/api/states" 2>/dev/null)" || http_code="000"
    if [[ "$http_code" == "200" ]] && jq -e 'type == "array"' "$tmp" >/dev/null 2>&1; then
      STATES_TMP="$tmp"
      LIVE_STATES=1
      return 0
    fi
  fi

  if [[ -n "${HA_ACCESS_TOKEN:-}" ]]; then
    local bases=()
    [[ -n "${HA_API_URL:-}" ]] && bases+=("${HA_API_URL}")
    bases+=("http://127.0.0.1:8123" "http://homeassistant:8123" "http://172.30.32.1:8123")
    for base in "${bases[@]}"; do
      http_code="$(curl -sS -o "$tmp" -w "%{http_code}" \
        -H "Authorization: Bearer ${HA_ACCESS_TOKEN}" \
        "${base}/api/states" 2>/dev/null)" || http_code="000"
      if [[ "$http_code" == "200" ]] && jq -e 'type == "array"' "$tmp" >/dev/null 2>&1; then
        STATES_TMP="$tmp"
        LIVE_STATES=1
        return 0
      fi
    done
  fi

  rm -f "$tmp"
  note_missing "live states (set HA_ACCESS_TOKEN or run from an add-on with SUPERVISOR_TOKEN)"
  return 1
}

load_restore_states() {
  local rs="${CONFIG}/.storage/core.restore_state"
  [[ -f "$rs" ]] || return 1
  echo "$rs"
}

yaml_climate_command_scan() {
  local label="$1"
  shift
  local paths=("$@")
  local found=0
  for p in "${paths[@]}"; do
    [[ -e "$p" ]] || continue
    if [[ -d "$p" ]]; then
      while IFS= read -r line; do
        found=1
        echo "$line"
      done < <(grep -rnE "$CLIMATE_SVC_RE|service:[[:space:]]*climate\." "$p" 2>/dev/null || true)
    else
      while IFS= read -r line; do
        found=1
        echo "$line"
      done < <(grep -nE "$CLIMATE_SVC_RE|service:[[:space:]]*climate\." "$p" 2>/dev/null || true)
    fi
  done
  [[ "$found" -eq 1 ]] || echo "(no climate service calls found under ${label})"
}

emit_ui_storage_climate_actions() {
  local kind="$1" file="$2"
  [[ -f "$file" ]] || return 0
  section "${kind} storage — climate physical command actions (${file##*/})"
  jq -r '
    def items:
      if .data.automations? then .data.automations
      elif .data.scripts? then .data.scripts
      elif .data.items? then .data.items
      else []
      end;
    def climate_nodes($root):
      [$root | .. | objects
        | select(
            ((.action? // "") | type == "string" and test("^climate\\."))
            or ((.service? // "") | type == "string" and test("^climate\\."))
          )];
    items[] as $item
    | ($item.alias // $item.id // "unknown") as $name
    | ($item.initial_state // null) as $initial
    | climate_nodes($item) as $nodes
    | select($nodes | length > 0)
    | "alias=\($name)\tinitial_state=\($initial)\tclimate_actions=\($nodes | length)",
      ($nodes[] | "  action=\(.action // .service)\ttarget=\(.target // .entity_id // .data.entity_id // "—")")
  ' "$file" 2>/dev/null | redact_stream || echo "(failed to parse ${file##*/} — jq error)"
}

{
  echo "# Home Assistant climate audit export"
  echo "# generated: $(date -Iseconds 2>/dev/null || date)"
  echo "# config root: ${CONFIG}"
  echo "# read-only: this script does not modify Home Assistant configuration"
  echo

  if ! have_jq; then
    echo "# audit_status: INCOMPLETE"
    echo "# error: jq is required for structured registry and storage parsing"
    note_missing "jq"
  fi

  fetch_live_states || true

  if [[ "$LIVE_STATES" -eq 1 ]] && have_jq; then
    AUDIT_STATUS="COMPLETE"
  else
    AUDIT_STATUS="INCOMPLETE"
  fi

  echo "# audit_status: ${AUDIT_STATUS}"
  if [[ "$LIVE_STATES" -eq 1 ]]; then
    echo "# live_runtime_states: ok (Home Assistant Core API)"
  else
    echo "# live_runtime_states: MISSING — inventory may omit current hvac/fan modes and automation on/off"
    echo "# fix: set shell env HA_ACCESS_TOKEN (long-lived token) or run inside a Supervisor add-on with SUPERVISOR_TOKEN"
  fi
  if [[ ${#MISSING[@]} -gt 0 ]]; then
    echo "# missing_sections: ${MISSING[*]}"
  fi
  echo

  section "Configuration includes (packages)"
  if [[ -f "${CONFIG}/configuration.yaml" ]]; then
    grep -nE '^\s*packages:|!include|homeassistant:|^automation:' "${CONFIG}/configuration.yaml" 2>/dev/null | redact_stream || true
  else
    echo "(configuration.yaml not found at ${CONFIG})"
    note_missing "configuration.yaml"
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

  section "Physical climate commands — YAML (filesystem)"
  yaml_climate_command_scan "config tree" \
    "${CONFIG}/automations.yaml" \
    "${CONFIG}/scripts.yaml" \
    "${CONFIG}/packages" \
    "${CONFIG}/blueprints" | redact_stream

  if [[ -f "${CONFIG}/configuration.yaml" ]]; then
    echo "--- configuration.yaml (inline climate services) ---"
    grep -nE "$CLIMATE_SVC_RE|service:[[:space:]]*climate\." "${CONFIG}/configuration.yaml" 2>/dev/null | redact_stream || true
  fi

  AUTO_STORE=""
  SCRIPT_STORE=""
  if AUTO_STORE="$(storage_file automations automation 2>/dev/null)"; then
    emit_ui_storage_climate_actions "Automation" "$AUTO_STORE"
  else
    section "Automation storage — climate actions"
    echo "(no .storage/automations or .storage/automation file)"
  fi
  if SCRIPT_STORE="$(storage_file scripts script 2>/dev/null)"; then
    emit_ui_storage_climate_actions "Script" "$SCRIPT_STORE"
  fi

  ER="${CONFIG}/.storage/core.entity_registry"
  DR="${CONFIG}/.storage/core.device_registry"
  AR="${CONFIG}/.storage/core.area_registry"
  RS=""
  if path="$(load_restore_states 2>/dev/null)"; then
    RS="$path"
  fi
  AUTO_SLURP="${AUTO_STORE:-$(empty_json_automations)}"
  DR_SLURP="${DR}"
  AR_SLURP="${AR}"
  [[ -f "$DR_SLURP" ]] || DR_SLURP="$(empty_json_areas_devices)"
  [[ -f "$AR_SLURP" ]] || AR_SLURP="$(empty_json_areas_devices)"
  RS_SLURP="${RS:-$(empty_json_restore)}"
  [[ -f "$RS_SLURP" ]] || RS_SLURP="$(empty_json_restore)"

  section "Climate entities (registry + areas + live attributes)"
  if [[ -f "$ER" ]] && have_jq; then
    if [[ "$LIVE_STATES" -eq 1 ]]; then
      jq -rn \
      --slurpfile er "$ER" \
      --slurpfile dr "$DR_SLURP" \
      --slurpfile ar "$AR_SLURP" \
      --slurpfile states "$STATES_TMP" \
      --argjson live 1 \
      '
      def area_name($id):
        if $id == null then ""
        else (($ar[0].data.areas // []) | map(select(.area_id == $id)) | .[0].name // $id)
        end;
      def device_label($id):
        if $id == null then ""
        else (($dr[0].data.devices // []) | map(select(.id == $id)) | .[0].name // $id)
        end;
      def live_state($eid):
        ($states[0] | map(select(.entity_id == $eid)) | .[0]);
      ($er[0].data.entities // [])[]
      | select(.entity_id | startswith("climate."))
      | . as $ent
      | (live_state($ent.entity_id)) as $ls
      | [
          $ent.entity_id,
          ($ent.disabled_by // "registry_enabled"),
          ($ent.platform // ""),
          ($ent.original_name // ""),
          area_name($ent.area_id),
          device_label($ent.device_id),
          (if $ls == null then "runtime_UNKNOWN" else $ls.state end),
          (if $ls == null then "" else ($ls.attributes.hvac_modes // []) | join(",") end),
          (if $ls == null then "" else ($ls.attributes.fan_modes // []) | join(",") end),
          (if $ls == null then "" else ($ls.attributes.current_temperature // "") end)
        ] | @tsv
      ' 2>/dev/null | sort | awk 'BEGIN{print "entity_id\tregistry_disabled_by\tplatform\tname\tarea\tdevice\truntime_state\thvac_modes\tfan_modes\tcurrent_temp"}1' || echo "(jq climate projection failed)"
    else
      jq -rn \
      --slurpfile er "$ER" \
      --slurpfile dr "$DR_SLURP" \
      --slurpfile ar "$AR_SLURP" \
      --argjson live 0 \
      '
      def area_name($id):
        if $id == null then ""
        else (($ar[0].data.areas // []) | map(select(.area_id == $id)) | .[0].name // $id)
        end;
      def device_label($id):
        if $id == null then ""
        else (($dr[0].data.devices // []) | map(select(.id == $id)) | .[0].name // $id)
        end;
      ($er[0].data.entities // [])[]
      | select(.entity_id | startswith("climate."))
      | [
          .entity_id,
          (.disabled_by // "registry_enabled"),
          (.platform // ""),
          (.original_name // ""),
          area_name(.area_id),
          device_label(.device_id),
          "runtime_UNKNOWN",
          "", "", ""
        ] | @tsv
      ' 2>/dev/null | sort | awk 'BEGIN{print "entity_id\tregistry_disabled_by\tplatform\tname\tarea\tdevice\truntime_state\thvac_modes\tfan_modes\tcurrent_temp"}1' || echo "(jq climate projection failed)"
    fi
  elif [[ -f "$ER" ]]; then
    echo "(install jq for structured climate registry export)"
    note_missing "jq climate registry"
  else
    echo "(entity registry not found)"
    note_missing "core.entity_registry"
  fi

  section "Room-related entities (registry projection)"
  if [[ -f "$ER" ]] && have_jq; then
    jq -r --arg re "$ROOM_RE" '
      .data.entities[]
      | select(.entity_id | test($re;"i"))
      | select(.entity_id | test("^(climate|sensor|input_|script|automation|timer|switch|fan)\\."))
      | [.entity_id, (.disabled_by // "registry_enabled"), (.original_name // ""), (.area_id // "")] | @tsv
    ' "$ER" 2>/dev/null | sort | awk 'BEGIN{print "entity_id\tregistry_disabled_by\tname\tarea_id"}1' || true
  fi

  section "Automations — registry, runtime, initial_state, climate writers"
  if [[ -f "$ER" ]] && have_jq; then
    if [[ "$LIVE_STATES" -eq 1 ]]; then
      jq -rn \
      --slurpfile er "$ER" \
      --slurpfile auto "$AUTO_SLURP" \
      --slurpfile states "$STATES_TMP" \
      --slurpfile restore "$RS_SLURP" \
      --argjson live 1 \
      '
      def storage_automations:
        if ($auto | length) == 0 then []
        else ($auto[0].data.automations // $auto[0].data.items // [])
        end;
      def storage_by_id($uid):
        storage_automations | map(select(.id == $uid)) | .[0];
      def storage_by_alias($name):
        storage_automations | map(select(.alias == $name)) | .[0];
      def live_state($eid):
        ($states[0] | map(select(.entity_id == $eid)) | .[0].state);
      def runtime($eid): live_state($eid);
      def has_climate_actions($obj):
        [$obj | .. | objects | select(
          ((.action? // "") | type == "string" and test("^climate\\."))
          or ((.service? // "") | type == "string" and test("^climate\\."))
        )] | length > 0;
      ($er[0].data.entities // [])[]
      | select(.entity_id | startswith("automation."))
      | . as $ent
      | ($ent.unique_id // "") as $uid
      | ($ent.original_name // "") as $oname
      | (storage_by_id($uid) // storage_by_alias($oname)) as $cfg
      | [
          $ent.entity_id,
          ($ent.disabled_by // "registry_enabled"),
          runtime($ent.entity_id),
          (if $cfg == null then "initial_state_UNKNOWN" else ($cfg.initial_state // "default_on") end),
          (if $cfg == null then "storage_config_UNKNOWN" else (if has_climate_actions($cfg) then "writes_climate" else "no_climate_in_storage" end) end),
          $oname
        ] | @tsv
    ' 2>/dev/null | sort | awk 'BEGIN{
      print "entity_id\tregistry_disabled_by\truntime_state\tinitial_state\tclimate_writes\tname"
    }1' || echo "(automation status projection failed)"
    else
      jq -rn \
      --slurpfile er "$ER" \
      --slurpfile auto "$AUTO_SLURP" \
      --slurpfile restore "$RS_SLURP" \
      --argjson live 0 \
      '
      def storage_automations:
        ($auto[0].data.automations // $auto[0].data.items // []);
      def storage_by_id($uid):
        storage_automations | map(select(.id == $uid)) | .[0];
      def storage_by_alias($name):
        storage_automations | map(select(.alias == $name)) | .[0];
      def restore_state($eid):
        ($restore[0].data[]? | select(.state.entity_id == $eid) | .state.state);
      def runtime($eid):
        if restore_state($eid) then restore_state($eid) + " (restore_state_fallback_STALE)"
        else "runtime_UNKNOWN"
        end;
      def has_climate_actions($obj):
        [$obj | .. | objects | select(
          ((.action? // "") | type == "string" and test("^climate\\."))
          or ((.service? // "") | type == "string" and test("^climate\\."))
        )] | length > 0;
      ($er[0].data.entities // [])[]
      | select(.entity_id | startswith("automation."))
      | . as $ent
      | ($ent.unique_id // "") as $uid
      | ($ent.original_name // "") as $oname
      | (storage_by_id($uid) // storage_by_alias($oname)) as $cfg
      | [
          $ent.entity_id,
          ($ent.disabled_by // "registry_enabled"),
          runtime($ent.entity_id),
          (if $cfg == null then "initial_state_UNKNOWN" else ($cfg.initial_state // "default_on") end),
          (if $cfg == null then "storage_config_UNKNOWN" else (if has_climate_actions($cfg) then "writes_climate" else "no_climate_in_storage" end) end),
          $oname
        ] | @tsv
    ' 2>/dev/null | sort | awk 'BEGIN{
      print "entity_id\tregistry_disabled_by\truntime_state\tinitial_state\tclimate_writes\tname"
    }1' || echo "(automation status projection failed)"
    fi
  else
    echo "(need jq and entity registry)"
  fi

  section "Lovelace — custom:two-state-thermostat cards only"
  if have_jq && [[ -d "${CONFIG}/.storage" ]]; then
    shopt -s nullglob
    local_files=("${CONFIG}/.storage/lovelace" "${CONFIG}/.storage"/lovelace.*)
    shopt -u nullglob
    found=0
    for lf in "${local_files[@]}"; do
      [[ -f "$lf" ]] || continue
      case "$(basename "$lf")" in
        lovelace_resources|lovelace.map) continue ;;
      esac
      cards="$(jq -c '
        [.. | objects | select(.type? == "custom:two-state-thermostat")
         | {type, entity, name, title, show_fan_mode, fan_entity, temperature_sensor}
         | with_entries(select(.value != null))]
      ' "$lf" 2>/dev/null)" || continue
      if [[ "$cards" != "[]" && -n "$cards" ]]; then
        found=1
        echo "### $(basename "$lf")"
        echo "$cards" | jq '.' 2>/dev/null || echo "$cards"
      fi
    done
    [[ "$found" -eq 1 ]] || echo "(no two-state-thermostat cards in lovelace storage files)"
  else
    echo "(jq required; only reads .storage/lovelace and .storage/lovelace.* — not other .storage files)"
  fi

  section "Room-related live states (temperature / humidity / climate)"
  if [[ "$LIVE_STATES" -eq 1 ]] && have_jq; then
    jq -r --arg re "$ROOM_RE" '
      .[]
      | select(.entity_id | test($re;"i"))
      | select(.entity_id | test("^(climate|sensor)\\."))
      | [.entity_id, .state,
         (.attributes.device_class // ""),
         (.attributes.unit_of_measurement // ""),
         (.attributes.current_temperature // .attributes.temperature // "")] | @tsv
    ' "$STATES_TMP" 2>/dev/null | sort | awk 'BEGIN{
      print "entity_id\tstate\tdevice_class\tunit\textra_temp"
    }1' || true
  else
    echo "INCOMPLETE: live Core API states unavailable."
    if [[ -n "$RS" && -f "$RS" ]] && have_jq; then
      echo "(fallback: last persisted states from core.restore_state — NOT live)"
      jq -r --arg re "$ROOM_RE" '
        .data[]?
        | .state
        | select(.entity_id | test($re;"i"))
        | select(.entity_id | test("^(climate|sensor)\\."))
        | [.entity_id, .state, "STALE_restore_state"] | @tsv
      ' "$RS" 2>/dev/null | sort || true
    fi
  fi

  section "Export limitations"
  cat <<'EOF'
- Room ownership is inferred from entity_id keywords only; confirm Kitchen, Family Room, Olivia, Alice, Main bedroom manually.
- UI automations edited only in YAML (automations.yaml) appear in the YAML scan; UI storage scan reads .storage/automations only.
- Automation traces, logbook, and history are not exported.
- secrets.yaml and auth/config-entry credential stores are never read.
- Attach this .txt (or .tar.gz) to continue the audit.
EOF

  if [[ "$AUDIT_STATUS" != "COMPLETE" ]]; then
    echo
    echo ">>> AUDIT INCOMPLETE: provide HA_ACCESS_TOKEN or run from a Supervisor add-on before relying on this inventory."
  fi

} | redact_stream > "$OUT"

ARCHIVE="${OUT%.txt}.tar.gz"
if command -v tar >/dev/null 2>&1; then
  tar -czf "$ARCHIVE" -C "$(dirname "$OUT")" "$(basename "$OUT")" 2>/dev/null || true
  echo "Wrote report: $OUT"
  echo "Wrote archive: $ARCHIVE"
  echo "audit_status: ${AUDIT_STATUS} (live_runtime_states=$([[ $LIVE_STATES -eq 1 ]] && echo ok || echo missing))"
else
  echo "Wrote report: $OUT"
  echo "audit_status: ${AUDIT_STATUS} (live_runtime_states=$([[ $LIVE_STATES -eq 1 ]] && echo ok || echo missing))"
fi
