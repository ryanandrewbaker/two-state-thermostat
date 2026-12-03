import {
  formatCardTitle,
  normalizeControllerEntity,
  resolveCardConfig,
  resolveFanOptionsFromConfig,
} from "./config";
import {
  ARC_END_ANGLE,
  ARC_START_ANGLE,
  ARC_SWEEP,
  AUTO_FAN_OPTION_VALUE,
  DEFAULT_BOOST_TEMPERATURE_OFFSET,
  DEFAULT_MAX_TEMP,
  DEFAULT_MIN_TEMP,
  DEFAULT_MINIMUM_TARGET_SEPARATION,
  DEFAULT_POWER_ON_MODE,
  DEFAULT_STATE_MAP,
  DEFAULT_TARGET_STEP,
  FAN_ONLY_HVAC_MODE,
} from "./constants";
import {
  expiryFromEntity,
  expiryFromShutoffTimerEntity,
  formatShutoffCountdown,
  remainingMsFromExpiry,
} from "./shutoff-timer";
import type {
  ArcGeometry,
  BoostState,
  CardViewState,
  ClimateRange,
  DryState,
  ShutoffTimerState,
  FanOption,
  FanState,
  HassEntity,
  HomeAssistant,
  HumidityState,
  OperatingStateKey,
  RawCardConfig,
  ResolvedCardConfig,
  TargetAdjustment,
} from "./types";

export function normalizeOperatingState(raw: string | undefined): OperatingStateKey {
  if (!raw || raw === "unavailable" || raw === "unknown") {
    return "unknown";
  }

  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const aliases: Record<string, OperatingStateKey> = {
    off: "off",
    idle: "idle",
    boost: "boost_heating",
    boost_heating: "boost_heating",
    maintain: "maintain_heating",
    maintain_heating: "maintain_heating",
    boost_cooling: "boost_cooling",
    maintain_cooling: "maintain_cooling",
  };

  return aliases[normalized] ?? "unknown";
}

export function getOperatingLabel(
  state: OperatingStateKey,
  stateMap?: Partial<Record<OperatingStateKey, string>>,
): string {
  return stateMap?.[state] ?? DEFAULT_STATE_MAP[state];
}

export function isEntityAvailable(entity: HassEntity | undefined): boolean {
  if (!entity) return false;
  return entity.state !== "unavailable" && entity.state !== "unknown";
}

export function getEntity(
  hass: HomeAssistant | undefined,
  entityId: string | undefined,
): HassEntity | undefined {
  if (!hass || !entityId) return undefined;
  return hass.states[entityId];
}

export function parseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function stepPrecision(step: number): number {
  return step.toString().includes(".")
    ? (step.toString().split(".")[1]?.length ?? 0)
    : 0;
}

export function roundToStep(value: number, step: number): number {
  const precision = stepPrecision(step);
  const rounded = Math.round(value / step) * step;
  return Number(rounded.toFixed(precision));
}

function ceilToStep(value: number, step: number): number {
  const precision = stepPrecision(step);
  const rounded = Math.ceil(value / step - Number.EPSILON) * step;
  return Number(rounded.toFixed(precision));
}

function floorToStep(value: number, step: number): number {
  const precision = stepPrecision(step);
  const rounded = Math.floor(value / step + Number.EPSILON) * step;
  return Number(rounded.toFixed(precision));
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function fitTargetPair(
  low: number,
  high: number,
  minTemp: number,
  maxTemp: number,
  step: number,
  minimumSeparation: number,
): TargetAdjustment {
  let targetLow = clampNumber(low, minTemp, maxTemp);
  let targetHigh = clampNumber(high, minTemp, maxTemp);

  if (targetHigh - targetLow < minimumSeparation) {
    targetHigh = ceilToStep(targetLow + minimumSeparation, step);
    if (targetHigh > maxTemp) {
      targetHigh = roundToStep(maxTemp, step);
      targetLow = floorToStep(targetHigh - minimumSeparation, step);
      targetLow = Math.max(minTemp, targetLow);
    }
  }

  return {
    targetLow: clampNumber(targetLow, minTemp, maxTemp),
    targetHigh: clampNumber(targetHigh, minTemp, maxTemp),
  };
}

export function normalizeOperatingStateFromHvacAction(
  hvacAction: string | undefined,
): OperatingStateKey {
  if (!hvacAction || hvacAction === "unavailable" || hvacAction === "unknown") {
    return "unknown";
  }

  const normalized = hvacAction.trim().toLowerCase();
  const map: Record<string, OperatingStateKey> = {
    off: "off",
    idle: "idle",
    heating: "maintain_heating",
    cooling: "maintain_cooling",
  };

  return map[normalized] ?? "unknown";
}

export function getDegradedOperatingLabel(hvacAction: string | undefined): string {
  if (!hvacAction) return "Unknown";
  const normalized = hvacAction.trim().toLowerCase();
  const labels: Record<string, string> = {
    off: "Off",
    idle: "Idle",
    heating: "Heating",
    cooling: "Cooling",
  };
  return labels[normalized] ?? "Unknown";
}

export function resolveFanOptions(
  config: RawCardConfig | ResolvedCardConfig,
): FanOption[] {
  if ("usesHvacActionFallback" in config) {
    return resolveFanOptionsFromConfig(config);
  }
  return config.fan_options?.length
    ? config.fan_options
    : resolveFanOptionsFromConfig(resolveCardConfig(undefined, config));
}

export function findFanOptionLabel(
  options: FanOption[],
  value: string | null | undefined,
): string {
  if (!value) return "—";
  const match = options.find(
    (option) => option.value.toLowerCase() === value.toLowerCase(),
  );
  return match?.label ?? value;
}

export function formatTimerRemaining(
  timerEntity: HassEntity | undefined,
): string | null {
  if (!timerEntity || !isEntityAvailable(timerEntity)) return null;
  if (timerEntity.state === "idle" || timerEntity.state === "paused") {
    return null;
  }

  const remaining = timerEntity.attributes.finishes_at;
  if (typeof remaining !== "string") {
    return timerEntity.state === "active" ? "Active" : null;
  }

  const finish = new Date(remaining).getTime();
  const diffMs = finish - Date.now();
  if (diffMs <= 0) return "0:00";

  const totalSeconds = Math.ceil(diffMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function validateConfig(config: RawCardConfig | ResolvedCardConfig): string[] {
  const errors: string[] = [];

  const entity = normalizeControllerEntity(config);
  if (!entity) {
    errors.push("Missing required configuration: entity");
  }

  const fanOptions = resolveFanOptions(config);
  const values = new Set(fanOptions.map((option) => option.value.toLowerCase()));
  if (values.size !== fanOptions.length) {
    errors.push("fan_options contains duplicate values");
  }

  const hasFanAuto = Boolean(config.fan_auto_entity);
  const hasFanOverride = Boolean(config.fan_override_entity);
  if (hasFanAuto !== hasFanOverride && (hasFanAuto || hasFanOverride)) {
    errors.push(
      "fan_auto_entity and fan_override_entity must both be configured together",
    );
  }

  return errors;
}

export function validateRuntime(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!hass) return { errors, warnings };

  const climate = getEntity(hass, config.entity);
  if (!climate) {
    errors.push(`Climate entity not found: ${config.entity}`);
  } else if (!isEntityAvailable(climate)) {
    errors.push(`Climate entity unavailable: ${config.entity}`);
  } else {
    const low = parseNumber(climate.attributes.target_temp_low);
    const high = parseNumber(climate.attributes.target_temp_high);
    const hvacMode =
      typeof climate.attributes.hvac_mode === "string"
        ? climate.attributes.hvac_mode
        : climate.state;
    if (hvacMode !== FAN_ONLY_HVAC_MODE && (low === null || high === null)) {
      errors.push("Climate entity does not expose target_temp_low/high");
    }
  }

  const dryActive = getDryState(hass, config).active;

  if (!dryActive) {
    if (config.usesHvacActionFallback) {
      warnings.push(
        "Boost/Maintain feedback requires an operating-state sensor; using climate hvac_action instead",
      );
    } else {
      const operating = getEntity(hass, config.operating_state_entity);
      if (!operating) {
        errors.push(
          `Operating state entity not found: ${config.operating_state_entity}`,
        );
      } else if (!isEntityAvailable(operating)) {
        errors.push(
          `Operating state entity unavailable: ${config.operating_state_entity}`,
        );
      }
    }
  }

  const optionalEntities: Array<{ id: string | undefined; label: string }> = [
    { id: config.temperature_entity, label: "Temperature sensor" },
    { id: config.boost_timer_entity, label: "Boost timer" },
    { id: config.boost_script_entity, label: "Boost script" },
    { id: config.boost_active_entity, label: "Boost active" },
    { id: config.dry_entity, label: "Dry mode" },
    { id: config.humidity_entity, label: "Humidity sensor" },
  ];

  for (const { id, label } of optionalEntities) {
    if (!id) continue;
    const entityState = getEntity(hass, id);
    if (entityState && !isEntityAvailable(entityState)) {
      warnings.push(`${label} references an unavailable entity: ${id}`);
    }
  }

  const fanOptions = resolveFanOptions(config);
  if (config.fan_override_entity) {
    const override = getEntity(hass, config.fan_override_entity);
    if (override && isEntityAvailable(override)) {
      const options = override.attributes.options;
      if (Array.isArray(options)) {
        for (const option of fanOptions) {
          if (
            !options.some(
              (value) => String(value).toLowerCase() === option.value.toLowerCase(),
            )
          ) {
            warnings.push(`Unsupported fan option in override entity: ${option.value}`);
          }
        }
      }
    }
  }

  return { errors, warnings };
}

export function getClimateRange(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): ClimateRange {
  const climate = getEntity(hass, config.entity);
  const temperature = getEntity(hass, config.temperature_entity);

  const currentFromSensor = parseNumber(temperature?.state);
  const currentFromClimate = parseNumber(climate?.attributes.current_temperature);
  const current = currentFromSensor ?? currentFromClimate;

  const targetLow = parseNumber(climate?.attributes.target_temp_low);
  const targetHigh = parseNumber(climate?.attributes.target_temp_high);
  const minTemp = parseNumber(climate?.attributes.min_temp) ?? DEFAULT_MIN_TEMP;
  const maxTemp = parseNumber(climate?.attributes.max_temp) ?? DEFAULT_MAX_TEMP;
  const step =
    config.target_step ??
    parseNumber(climate?.attributes.target_temp_step) ??
    DEFAULT_TARGET_STEP;
  const hvacMode =
    typeof climate?.attributes.hvac_mode === "string"
      ? climate.attributes.hvac_mode
      : (climate?.state ?? null);
  const isOn = hvacMode !== null && hvacMode !== "off";

  return {
    current,
    targetLow,
    targetHigh,
    minTemp,
    maxTemp,
    step,
    hvacMode,
    isOn,
  };
}

export function clampTargetRange(
  low: number,
  high: number,
  minTemp: number,
  maxTemp: number,
  step: number,
  minimumSeparation: number,
): TargetAdjustment {
  return fitTargetPair(
    roundToStep(low, step),
    roundToStep(high, step),
    minTemp,
    maxTemp,
    step,
    minimumSeparation,
  );
}

export function applyAuthoritativeTarget(
  current: ClimateRange,
  which: "low" | "high",
  requested: number,
  minimumSeparation: number,
): TargetAdjustment | null {
  if (current.targetLow === null || current.targetHigh === null) return null;

  const { minTemp, maxTemp, step } = current;
  const requestedRounded = clampNumber(roundToStep(requested, step), minTemp, maxTemp);

  if (which === "low") {
    let targetLow = requestedRounded;
    const existingHigh = roundToStep(current.targetHigh, step);
    const minHigh = ceilToStep(targetLow + minimumSeparation, step);
    let targetHigh = Math.max(existingHigh, minHigh);

    if (targetHigh > maxTemp) {
      targetHigh = roundToStep(maxTemp, step);
      targetLow = floorToStep(targetHigh - minimumSeparation, step);
      targetLow = Math.max(minTemp, targetLow);
    }

    return fitTargetPair(
      targetLow,
      targetHigh,
      minTemp,
      maxTemp,
      step,
      minimumSeparation,
    );
  }

  let targetHigh = requestedRounded;
  const existingLow = roundToStep(current.targetLow, step);
  const maxLow = floorToStep(targetHigh - minimumSeparation, step);
  let targetLow = Math.min(existingLow, maxLow);

  if (targetLow < minTemp) {
    targetLow = roundToStep(minTemp, step);
    targetHigh = ceilToStep(targetLow + minimumSeparation, step);
    targetHigh = Math.min(maxTemp, targetHigh);
  }

  return fitTargetPair(
    targetLow,
    targetHigh,
    minTemp,
    maxTemp,
    step,
    minimumSeparation,
  );
}

export function adjustTarget(
  current: ClimateRange,
  which: "low" | "high",
  delta: number,
  minimumSeparation: number,
): TargetAdjustment | null {
  if (current.targetLow === null || current.targetHigh === null) return null;

  const requested =
    which === "low" ? current.targetLow + delta : current.targetHigh + delta;

  return applyAuthoritativeTarget(current, which, requested, minimumSeparation);
}

export function getFanState(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): FanState {
  const options = resolveFanOptions(config);
  const fanAuto = getEntity(hass, config.fan_auto_entity);
  const fanOverride = getEntity(hass, config.fan_override_entity);
  const effective = getEntity(hass, config.effective_fan_entity);
  const recommended = getEntity(hass, config.recommended_fan_entity);

  const hasPreferredModel = Boolean(
    config.fan_auto_entity && config.fan_override_entity,
  );
  const hasSimplifiedModel = Boolean(!hasPreferredModel && config.fan_override_entity);

  if (!hasPreferredModel && !hasSimplifiedModel) {
    return {
      available: false,
      isAuto: false,
      manualValue: null,
      effectiveValue: null,
      recommendedValue: null,
      displayLabel: "",
      sliderIndex: 0,
      readOnly: true,
      usesSimplifiedModel: false,
    };
  }

  const boostActive = getBoostState(hass, config).active;

  if (hasPreferredModel) {
    const isAuto = fanAuto?.state === "on";
    const manualValue = fanOverride?.state ?? null;
    const effectiveValue = effective?.state ?? recommended?.state ?? manualValue;
    const recommendedValue = recommended?.state ?? null;
    const displayValue = isAuto
      ? (effectiveValue ?? recommendedValue)
      : (manualValue ?? effectiveValue);
    const displayLabel = isAuto
      ? `Auto · ${findFanOptionLabel(options, displayValue)}`
      : `Manual · ${findFanOptionLabel(options, displayValue)}`;
    const sliderIndex = Math.max(
      0,
      options.findIndex(
        (option) => option.value.toLowerCase() === String(displayValue).toLowerCase(),
      ),
    );

    return {
      available: true,
      isAuto,
      manualValue,
      effectiveValue,
      recommendedValue,
      displayLabel,
      sliderIndex: sliderIndex === -1 ? 0 : sliderIndex,
      readOnly: boostActive,
      usesSimplifiedModel: false,
    };
  }

  const overrideValue = fanOverride?.state ?? null;
  const isAuto =
    overrideValue?.toLowerCase() === AUTO_FAN_OPTION_VALUE ||
    overrideValue?.toLowerCase() === "automatic";
  const displayValue = isAuto
    ? (effective?.state ?? recommended?.state ?? options[0]?.value ?? null)
    : overrideValue;
  const displayLabel = isAuto
    ? `Auto · ${findFanOptionLabel(options, displayValue)}`
    : `Manual · ${findFanOptionLabel(options, displayValue)}`;
  const sliderIndex = Math.max(
    0,
    options.findIndex(
      (option) => option.value.toLowerCase() === String(displayValue).toLowerCase(),
    ),
  );

  return {
    available: true,
    isAuto,
    manualValue: overrideValue,
    effectiveValue: effective?.state ?? null,
    recommendedValue: recommended?.state ?? null,
    displayLabel,
    sliderIndex: sliderIndex === -1 ? 0 : sliderIndex,
    readOnly: boostActive,
    usesSimplifiedModel: true,
  };
}

export function resolveShutoffExpiryMs(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
  nowMs = Date.now(),
): number | null {
  const epochId = config.shutoff_expires_epoch_entity;
  if (epochId) {
    const epoch = parseNumber(getEntity(hass, epochId)?.state);
    if (epoch !== null && epoch > 0) {
      const epochMs = Math.round(epoch * 1000);
      if (remainingMsFromExpiry(epochMs, nowMs) > 0) return epochMs;
    }
  }

  const datetimeMs = expiryFromEntity(getEntity(hass, config.shutoff_expires_entity));
  if (datetimeMs !== null && remainingMsFromExpiry(datetimeMs, nowMs) > 0) {
    return datetimeMs;
  }

  const timerMs = expiryFromShutoffTimerEntity(
    getEntity(hass, config.shutoff_timer_entity),
    nowMs,
  );
  if (timerMs !== null && remainingMsFromExpiry(timerMs, nowMs) > 0) {
    return timerMs;
  }

  return datetimeMs ?? timerMs;
}

export function isShutoffBackendReady(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): boolean {
  if (
    !hass ||
    !config.shutoff_confirm_script_entity ||
    !config.shutoff_expires_entity
  ) {
    return false;
  }
  return Boolean(
    getEntity(hass, config.shutoff_confirm_script_entity) &&
    getEntity(hass, config.shutoff_expires_entity),
  );
}

export function getShutoffTimerState(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): ShutoffTimerState {
  const available = Boolean(
    config.shutoff_confirm_script_entity && config.shutoff_expires_entity,
  );
  const backendReady = available && isShutoffBackendReady(hass, config);
  const expiresAtMs = resolveShutoffExpiryMs(hass, config);
  const active =
    backendReady && expiresAtMs !== null && remainingMsFromExpiry(expiresAtMs) > 0;

  return {
    available,
    backendReady,
    active,
    expiresAtMs,
    remainingLabel:
      active && expiresAtMs !== null ? formatShutoffCountdown(expiresAtMs) : null,
    hasCancel: Boolean(config.shutoff_cancel_script_entity),
  };
}

export function getBoostState(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): BoostState {
  const available = Boolean(config.boost_script_entity);
  const activeEntity = getEntity(hass, config.boost_active_entity);
  const timerEntity = getEntity(hass, config.boost_timer_entity);
  const active = activeEntity?.state === "on" || timerEntity?.state === "active";

  return {
    available,
    active,
    remaining:
      config.show_countdown === false ? null : formatTimerRemaining(timerEntity),
    hasCancel: Boolean(config.boost_cancel_script_entity),
  };
}

export function getDryState(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): DryState {
  const configured = Boolean(config.dry_entity);
  if (!configured) {
    return { configured: false, active: false };
  }

  const entity = getEntity(hass, config.dry_entity);
  return {
    configured: true,
    active: entity?.state === "on",
  };
}

export function getHumidityState(
  hass: HomeAssistant | undefined,
  config: ResolvedCardConfig,
): HumidityState {
  const configured = Boolean(config.humidity_entity);
  if (!configured) {
    return { configured: false, value: null };
  }

  const entity = getEntity(hass, config.humidity_entity);
  if (!isEntityAvailable(entity)) {
    return { configured: true, value: null };
  }

  return {
    configured: true,
    value: parseNumber(entity?.state),
  };
}

export function formatHumidity(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—%";
  return `${Math.round(value)}%`;
}

export function buildCardViewState(
  hass: HomeAssistant | undefined,
  rawConfig: RawCardConfig,
): CardViewState {
  const config = resolveCardConfig(hass, rawConfig);
  const configErrors = validateConfig(config);
  const runtime = validateRuntime(hass, config);
  const dry = getDryState(hass, config);
  const humidity = getHumidityState(hass, config);
  const climate = getClimateRange(hass, config);

  let operatingState: OperatingStateKey;
  let operatingLabel: string;

  if (dry.active) {
    operatingState = "dry";
    operatingLabel = getOperatingLabel("dry", config.state_map);
  } else if (climate.hvacMode === FAN_ONLY_HVAC_MODE) {
    operatingState = "fan";
    operatingLabel = getOperatingLabel("fan", config.state_map);
  } else if (config.usesHvacActionFallback) {
    const climateEntity = getEntity(hass, config.entity);
    const hvacAction =
      typeof climateEntity?.attributes.hvac_action === "string"
        ? climateEntity.attributes.hvac_action
        : undefined;
    operatingState = normalizeOperatingStateFromHvacAction(hvacAction);
    operatingLabel = getDegradedOperatingLabel(hvacAction);
  } else {
    const operatingEntity = getEntity(hass, config.operating_state_entity);
    operatingState = normalizeOperatingState(operatingEntity?.state);
    operatingLabel = getOperatingLabel(operatingState, config.state_map);
  }

  return {
    title: formatCardTitle(hass, rawConfig, config.entity),
    operatingState,
    operatingLabel,
    climate,
    fan: getFanState(hass, config),
    boost: getBoostState(hass, config),
    shutoff: getShutoffTimerState(hass, config),
    dry,
    humidity,
    errors: [...configErrors, ...runtime.errors],
    warnings: runtime.warnings,
  };
}

export function tempToAngle(temp: number, minTemp: number, maxTemp: number): number {
  const ratio = (temp - minTemp) / (maxTemp - minTemp);
  const clamped = Math.max(0, Math.min(1, ratio));
  return ARC_START_ANGLE + clamped * ARC_SWEEP;
}

export function clampAngleToArc(angleDeg: number): number {
  let angle = angleDeg;
  while (angle < ARC_START_ANGLE) angle += 360;
  while (angle > ARC_END_ANGLE) angle -= 360;

  if (angle >= ARC_START_ANGLE && angle <= ARC_END_ANGLE) {
    return angle;
  }

  const normalized = ((angleDeg % 360) + 360) % 360;
  const startDist = Math.abs(normalized - ARC_START_ANGLE);
  const endDist = Math.abs(normalized - (ARC_END_ANGLE - 360));
  return startDist <= endDist ? ARC_START_ANGLE : ARC_END_ANGLE;
}

export function angleToTemp(
  angleDeg: number,
  minTemp: number,
  maxTemp: number,
): number {
  const clampedAngle = clampAngleToArc(angleDeg);
  const ratio = (clampedAngle - ARC_START_ANGLE) / ARC_SWEEP;
  return minTemp + ratio * (maxTemp - minTemp);
}

export function targetFromAngle(
  angleDeg: number,
  which: "low" | "high",
  climate: ClimateRange,
  minimumSeparation: number,
): TargetAdjustment | null {
  if (climate.targetLow === null || climate.targetHigh === null) return null;

  const rawTemp = angleToTemp(angleDeg, climate.minTemp, climate.maxTemp);
  const requested = roundToStep(rawTemp, climate.step);
  return applyAuthoritativeTarget(climate, which, requested, minimumSeparation);
}

export function getArcGeometry(climate: ClimateRange): ArcGeometry {
  return {
    currentAngle:
      climate.current === null
        ? null
        : tempToAngle(climate.current, climate.minTemp, climate.maxTemp),
    lowAngle:
      climate.targetLow === null
        ? null
        : tempToAngle(climate.targetLow, climate.minTemp, climate.maxTemp),
    highAngle:
      climate.targetHigh === null
        ? null
        : tempToAngle(climate.targetHigh, climate.minTemp, climate.maxTemp),
    startAngle: ARC_START_ANGLE,
    endAngle: ARC_END_ANGLE,
  };
}

export type StateLabelTone = "heat" | "cool" | "dry" | "fan" | "neutral";

export function getStateLabelTone(state: OperatingStateKey): StateLabelTone {
  switch (state) {
    case "boost_heating":
    case "maintain_heating":
      return "heat";
    case "boost_cooling":
    case "maintain_cooling":
      return "cool";
    case "dry":
      return "dry";
    case "fan":
      return "fan";
    default:
      return "neutral";
  }
}

export function isHeatingState(state: OperatingStateKey): boolean {
  return state === "boost_heating" || state === "maintain_heating";
}

export function isCoolingState(state: OperatingStateKey): boolean {
  return state === "boost_cooling" || state === "maintain_cooling";
}

export interface ArcAngleSegment {
  start: number;
  end: number;
}

export interface ArcRemainingSegments {
  heatBase: ArcAngleSegment | null;
  heatRemaining: ArcAngleSegment | null;
  coolBase: ArcAngleSegment | null;
  coolRemaining: ArcAngleSegment | null;
}

export interface BoostArcOverlay {
  kind: "heat" | "cool";
  originalTarget: number;
  boostedTarget: number;
  knobClimate: ClimateRange;
  segment: ArcAngleSegment | null;
}

function boostOverlaySegment(
  climate: ClimateRange,
  fromTemp: number,
  toTemp: number,
): ArcAngleSegment | null {
  if (toTemp - fromTemp < climate.step / 2) return null;

  return {
    start: tempToAngle(fromTemp, climate.minTemp, climate.maxTemp),
    end: tempToAngle(toTemp, climate.minTemp, climate.maxTemp),
  };
}

export function getBoostArcOverlay(
  climate: ClimateRange,
  operatingState: OperatingStateKey,
  boostActive: boolean,
): BoostArcOverlay | null {
  if (!boostActive) return null;
  if (climate.targetLow === null || climate.targetHigh === null) return null;

  const { minTemp, maxTemp, step } = climate;

  if (isHeatingState(operatingState)) {
    const originalTarget = climate.targetLow;
    const boostedTarget = Math.min(
      maxTemp,
      climate.targetHigh,
      roundToStep(originalTarget + DEFAULT_BOOST_TEMPERATURE_OFFSET, step),
    );
    if (boostedTarget <= originalTarget) return null;

    return {
      kind: "heat",
      originalTarget,
      boostedTarget,
      knobClimate: climate,
      segment: boostOverlaySegment(climate, originalTarget, boostedTarget),
    };
  }

  if (isCoolingState(operatingState)) {
    const originalTarget = climate.targetHigh;
    const boostedTarget = Math.max(
      minTemp,
      climate.targetLow,
      roundToStep(originalTarget - DEFAULT_BOOST_TEMPERATURE_OFFSET, step),
    );
    if (boostedTarget >= originalTarget) return null;

    return {
      kind: "cool",
      originalTarget,
      boostedTarget,
      knobClimate: climate,
      segment: boostOverlaySegment(climate, boostedTarget, originalTarget),
    };
  }

  return null;
}

export function getArcRemainingSegments(
  geo: ArcGeometry,
  operatingState: OperatingStateKey,
  dragTarget: "low" | "high" | null = null,
): ArcRemainingSegments {
  const { startAngle, endAngle, currentAngle, lowAngle, highAngle } = geo;
  let heatBase: ArcAngleSegment | null = null;
  let heatRemaining: ArcAngleSegment | null = null;
  let coolBase: ArcAngleSegment | null = null;
  let coolRemaining: ArcAngleSegment | null = null;

  const showHeatGap =
    currentAngle !== null &&
    lowAngle !== null &&
    currentAngle < lowAngle &&
    (isHeatingState(operatingState) || dragTarget === "low");

  if (lowAngle !== null) {
    if (showHeatGap) {
      heatBase = { start: startAngle, end: currentAngle };
      heatRemaining = { start: currentAngle, end: lowAngle };
    } else {
      heatBase = { start: startAngle, end: lowAngle };
    }
  }

  const showCoolGap =
    currentAngle !== null &&
    highAngle !== null &&
    currentAngle > highAngle &&
    (isCoolingState(operatingState) || dragTarget === "high");

  if (highAngle !== null) {
    if (showCoolGap) {
      coolRemaining = { start: highAngle, end: currentAngle };
      coolBase = { start: currentAngle, end: endAngle };
    } else {
      coolBase = { start: highAngle, end: endAngle };
    }
  }

  return { heatBase, heatRemaining, coolBase, coolRemaining };
}

export function getResolvedPowerOnMode(config: ResolvedCardConfig): string {
  return config.power_on_mode ?? DEFAULT_POWER_ON_MODE;
}

export function getMinimumTargetSeparation(config: ResolvedCardConfig): number {
  return config.minimum_target_separation ?? DEFAULT_MINIMUM_TARGET_SEPARATION;
}

export { resolveCardConfig };

export function describeArcState(state: OperatingStateKey): {
  warmActive: boolean;
  coolActive: boolean;
  warmStrong: boolean;
  coolStrong: boolean;
  subdued: boolean;
} {
  switch (state) {
    case "off":
      return {
        warmActive: false,
        coolActive: false,
        warmStrong: false,
        coolStrong: false,
        subdued: true,
      };
    case "idle":
      return {
        warmActive: true,
        coolActive: true,
        warmStrong: false,
        coolStrong: false,
        subdued: false,
      };
    case "boost_heating":
      return {
        warmActive: true,
        coolActive: false,
        warmStrong: true,
        coolStrong: false,
        subdued: false,
      };
    case "maintain_heating":
      return {
        warmActive: true,
        coolActive: false,
        warmStrong: false,
        coolStrong: false,
        subdued: false,
      };
    case "boost_cooling":
      return {
        warmActive: false,
        coolActive: true,
        warmStrong: false,
        coolStrong: true,
        subdued: false,
      };
    case "maintain_cooling":
      return {
        warmActive: false,
        coolActive: true,
        warmStrong: false,
        coolStrong: false,
        subdued: false,
      };
    case "dry":
    case "fan":
      return {
        warmActive: false,
        coolActive: false,
        warmStrong: false,
        coolStrong: false,
        subdued: false,
      };
    default:
      return {
        warmActive: true,
        coolActive: true,
        warmStrong: false,
        coolStrong: false,
        subdued: false,
      };
  }
}
