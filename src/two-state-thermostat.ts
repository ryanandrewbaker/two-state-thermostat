import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import "./editor";
import "./components/boost-button";
import "./components/climate-dial";
import "./components/fan-mode-button";
import "./components/fan-slider";
import "./components/power-button";
import "./components/shutoff-timer-dial";
import "./components/timer-button";
import { isCompatibleClimateEntity } from "./config";
import {
  AUTO_FAN_OPTION_VALUE,
  CARD_ELEMENT,
  CARD_NAME,
  CARD_TYPE,
  CARD_VERSION,
  DOCUMENTATION_URL,
} from "./constants";
import {
  buildCardViewState,
  getMinimumTargetSeparation,
  resolveCardConfig,
  resolveFanOptions,
  validateConfig,
} from "./state";
import {
  durationMsFromMinutes,
  formatShutoffCountdownHoursMinutes,
  isVirtualClimateActiveForShutoff,
  remainingMsFromExpiry,
  roundRemainingToSelectableMinutes,
} from "./shutoff-timer";
import type { ShutoffDialPhase } from "./components/shutoff-timer-dial";
import {
  cancelBoost,
  cancelDry,
  cancelShutoffTimer,
  confirmShutoffTimer,
  setFanAuto,
  setFanOnlyMode,
  setFanOverride,
  setPower,
  setTemperature,
  triggerBoost,
} from "./services";
import { cardStyles } from "./styles";
import type {
  CardGridOptions,
  HomeAssistant,
  RawCardConfig,
  ResolvedCardConfig,
  TargetAdjustment,
} from "./types";

@customElement(CARD_ELEMENT)
export class TwoStageThermostatCard extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config!: RawCardConfig;
  @state() private _pending = false;
  @state() private _shutoffUi: "normal" | "setting" | "confirm" = "normal";
  @state() private _shutoffDraftMinutes = 0;
  @state() private _shutoffEditHadActive = false;
  @state() private _shutoffEditExpiresMs: number | null | undefined = undefined;
  @state() private _countdownTick = 0;
  /** Until HA expiry entities refresh after confirm */
  @state() private _shutoffOptimisticExpiresMs: number | null = null;

  private _countdownTimer: number | undefined;

  static styles = [cardStyles];

  public setConfig(config: RawCardConfig): void {
    const errors = validateConfig(config);
    const hasEntity = Boolean(config.entity?.trim() || config.climate_entity?.trim());
    if (hasEntity && errors.length) {
      throw new Error(errors.join("; "));
    }
    this._config = config;
  }

  public static getConfigElement() {
    return document.createElement(`${CARD_ELEMENT}-editor`);
  }

  public static getStubConfig(): Partial<RawCardConfig> {
    return {};
  }

  /**
   * Approximate row count for legacy Masonry layouts.
   * Sections dashboards use {@link getGridOptions} instead.
   */
  public getCardSize(): number {
    return 8;
  }

  public getGridOptions(): CardGridOptions {
    return {
      columns: 6,
      min_columns: 6,
      rows: 8,
      min_rows: 7,
    };
  }

  private _resolvedConfig(): ResolvedCardConfig {
    return resolveCardConfig(this.hass, this._config);
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._startCountdownTimer();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopCountdownTimer();
  }

  protected updated(changed: Map<string | number | symbol, unknown>): void {
    super.updated(changed);
    if (changed.has("hass")) {
      this._syncShutoffExpiryWhileEditing();
      this._startCountdownTimer();
    }
  }

  private _startCountdownTimer(): void {
    if (this._countdownTimer !== undefined) return;
    this._countdownTimer = window.setInterval(() => {
      this._countdownTick += 1;
      this._syncShutoffExpiryWhileEditing();
    }, 1000);
  }

  private _stopCountdownTimer(): void {
    if (this._countdownTimer === undefined) return;
    window.clearInterval(this._countdownTimer);
    this._countdownTimer = undefined;
  }

  private _syncShutoffExpiryWhileEditing(): void {
    if (!this.hass || this._shutoffUi === "normal") return;
    const view = buildCardViewState(this.hass, this._config);
    const systemOn = isVirtualClimateActiveForShutoff({
      climateOn: view.climate.isOn,
      dryActive: view.dry.active,
      operatingState: view.operatingState,
    });
    if (!systemOn) {
      this._resetShutoffUi();
      return;
    }
    if (this._shutoffEditHadActive && !view.shutoff.active) {
      this._resetShutoffUi();
      return;
    }
    if (!this._shutoffEditHadActive && view.shutoff.active) {
      this._resetShutoffUi();
      return;
    }
    if (
      this._shutoffEditExpiresMs !== undefined &&
      view.shutoff.expiresAtMs !== this._shutoffEditExpiresMs
    ) {
      if (!view.shutoff.active) {
        this._resetShutoffUi();
        return;
      }
      this._shutoffEditExpiresMs = view.shutoff.expiresAtMs;
      this._shutoffEditHadActive = true;
      if (view.shutoff.expiresAtMs !== null) {
        const remainMs = remainingMsFromExpiry(view.shutoff.expiresAtMs);
        this._shutoffDraftMinutes = roundRemainingToSelectableMinutes(remainMs);
      }
    }
  }

  private _resetShutoffUi(): void {
    this._shutoffUi = "normal";
    this._shutoffDraftMinutes = 0;
    this._shutoffEditHadActive = false;
    this._shutoffEditExpiresMs = undefined;
  }

  private _effectiveShutoffExpiresMs(
    view: ReturnType<typeof buildCardViewState>,
  ): number | null {
    void this._countdownTick;
    const haExpires = view.shutoff.expiresAtMs;
    const optimistic = this._shutoffOptimisticExpiresMs;
    if (haExpires !== null && remainingMsFromExpiry(haExpires) > 0) {
      if (optimistic !== null) this._shutoffOptimisticExpiresMs = null;
      return haExpires;
    }
    if (optimistic !== null && remainingMsFromExpiry(optimistic) > 0) {
      return optimistic;
    }
    if (optimistic !== null) this._shutoffOptimisticExpiresMs = null;
    return haExpires;
  }

  private _shutoffVisuallyActive(view: ReturnType<typeof buildCardViewState>): boolean {
    if (!view.shutoff.backendReady) return false;
    const expires = this._effectiveShutoffExpiresMs(view);
    return expires !== null && remainingMsFromExpiry(expires) > 0;
  }

  private _liveShutoffCountdownHm(
    view: ReturnType<typeof buildCardViewState>,
  ): string | null {
    const expires = this._effectiveShutoffExpiresMs(view);
    if (!this._shutoffVisuallyActive(view) || expires === null) return null;
    return formatShutoffCountdownHoursMinutes(expires);
  }

  render() {
    if (!this._config) return html``;

    const view = buildCardViewState(this.hass, this._config);
    const resolved = this._resolvedConfig();
    const fanOptions = resolveFanOptions(resolved);
    const disabled = this._pending || view.errors.length > 0;
    const configuringTimer = this._shutoffUi !== "normal";
    const shutoffCountdownHm = this._liveShutoffCountdownHm(view);
    const virtualActive = isVirtualClimateActiveForShutoff({
      climateOn: view.climate.isOn,
      dryActive: view.dry.active,
      operatingState: view.operatingState,
    });
    const showTimerButton =
      view.shutoff.available && virtualActive && !configuringTimer;
    const timerDisabled = disabled || !view.shutoff.backendReady;
    const timerButton = showTimerButton
      ? html`
          <timer-button
            .active=${this._shutoffVisuallyActive(view)}
            .countdown=${shutoffCountdownHm}
            .disabled=${timerDisabled}
            .title=${
              view.shutoff.backendReady
                ? shutoffCountdownHm
                  ? `Shuts off in ${shutoffCountdownHm}`
                  : "Shutoff timer"
                : "Timer not enabled on this Home Assistant instance yet"
            }
            @timer-press=${this._openShutoffEditor}
          ></timer-button>
        `
      : nothing;
    const timerDialPhase: ShutoffDialPhase =
      this._shutoffUi === "confirm" ? "confirm" : "setting";

    if (view.errors.length) {
      return html`
        <ha-card>
          <div class="card">
            <div class="error">${view.errors.join(" ")}</div>
          </div>
        </ha-card>
      `;
    }

    return html`
      <ha-card>
        <div class="card">
          <div class="title">${view.title}</div>
          ${
            shutoffCountdownHm && !configuringTimer
              ? html`
                  <div class="shutoff-active-strip" aria-live="polite">
                    ${shutoffCountdownHm} until shutoff
                  </div>
                `
              : nothing
          }

          <div class="dial-section">
            ${
              configuringTimer
                ? html`
                    <shutoff-timer-dial
                      .minutes=${this._shutoffDraftMinutes}
                      .phase=${timerDialPhase}
                      .operatingState=${view.operatingState}
                      .showRemove=${this._shutoffEditHadActive}
                      .disabled=${disabled}
                      @shutoff-duration-change=${this._handleShutoffDraftChange}
                      @shutoff-duration-release=${this._handleShutoffDraftRelease}
                      @shutoff-confirm=${this._handleShutoffConfirm}
                      @shutoff-cancel-setup=${this._handleShutoffCancelSetup}
                      @shutoff-remove=${this._handleShutoffRemove}
                    ></shutoff-timer-dial>
                  `
                : html`
                    <climate-dial
                      .viewState=${view}
                      .disabled=${disabled}
                      .minimumTargetSeparation=${getMinimumTargetSeparation(resolved)}
                      @target-change=${this._handleTargetChange}
                    ></climate-dial>
                  `
            }
            ${
              configuringTimer
                ? nothing
                : html`
                    <div
                      class="dial-controls ${view.operatingState === "fan" ? "fan" : ""}"
                    >
                      <power-button
                        .on=${view.climate.isOn || view.dry.active}
                        .dry=${view.dry.active}
                        .fan=${view.operatingState === "fan"}
                        .disabled=${disabled}
                        @power-toggle=${this._togglePower}
                      ></power-button>
                      ${
                        view.dry.active
                          ? nothing
                          : html`
                              <fan-mode-button
                                .active=${view.operatingState === "fan"}
                                .disabled=${disabled}
                                @fan-mode-toggle=${this._toggleFanOnly}
                              ></fan-mode-button>
                            `
                      }
                      ${
                        view.dry.active
                          ? html`
                              ${timerButton}
                              <boost-button
                                .switchMode=${true}
                                .active=${false}
                                .disabled=${disabled}
                                .remaining=${null}
                                .hasCancel=${false}
                                @switch-mode=${this._handleSwitchMode}
                              ></boost-button>
                            `
                          : html`
                              ${timerButton}
                              ${
                                view.operatingState === "fan"
                                  ? nothing
                                  : view.boost.available
                                    ? html`
                                        <boost-button
                                          .switchMode=${false}
                                          .active=${view.boost.active}
                                          .disabled=${disabled}
                                          .remaining=${view.boost.remaining}
                                          .hasCancel=${view.boost.hasCancel}
                                          @boost-press=${this._handleBoost}
                                          @boost-cancel=${this._handleBoostCancel}
                                        ></boost-button>
                                      `
                                    : nothing
                              }
                            `
                      }
                    </div>
                  `
            }
          </div>

          ${
            view.fan.available && !view.dry.active && !configuringTimer
              ? html`
                  <div class="fan-section">
                    <div class="fan-row">
                      <button
                        class="auto-toggle ${view.fan.isAuto ? "active" : ""}"
                        type="button"
                        aria-label="${
                          view.fan.isAuto
                            ? "Disable automatic fan"
                            : "Enable automatic fan"
                        }"
                        aria-pressed=${view.fan.isAuto ? "true" : "false"}
                        ?disabled=${disabled || view.boost.active}
                        @click=${this._toggleFanAuto}
                      >
                        Auto
                      </button>
                      <fan-slider
                        .options=${fanOptions}
                        .index=${view.fan.sliderIndex}
                        .readOnly=${view.fan.readOnly}
                        .isAuto=${view.fan.isAuto}
                        @fan-select=${this._handleFanSelect}
                      ></fan-slider>
                      ${
                        resolved.show_recommended_fan !== false &&
                        view.fan.recommendedValue
                          ? html`
                              <span
                                class="fan-rec"
                                title="Recommended fan speed: ${view.fan.recommendedValue}"
                              >
                                Rec: ${view.fan.recommendedValue}
                              </span>
                            `
                          : nothing
                      }
                    </div>
                  </div>
                `
              : nothing
          }
          ${
            view.warnings.length
              ? html`<div class="warning">${view.warnings.join(" ")}</div>`
              : nothing
          }
          <div class="card-version" title="Card version">v${CARD_VERSION}</div>
        </div>
      </ha-card>
    `;
  }

  private async _withPending<T>(action: () => Promise<T>): Promise<T | void> {
    if (this._pending || !this.hass) return;
    this._pending = true;
    try {
      return await action();
    } finally {
      this._pending = false;
    }
  }

  private async _togglePower() {
    if (!this.hass) return;
    const resolved = this._resolvedConfig();
    const view = buildCardViewState(this.hass, this._config);
    const systemOn = view.climate.isOn || view.dry.active;
    await this._withPending(() => setPower(this.hass!, resolved, !systemOn));
  }

  private async _handleTargetChange(event: CustomEvent<TargetAdjustment>) {
    if (!this.hass || !event.detail) return;
    const resolved = this._resolvedConfig();
    const view = buildCardViewState(this.hass, this._config);
    if (view.dry.active || view.operatingState === "fan") return;
    await this._withPending(async () => {
      if (view.boost.active) {
        await cancelBoost(this.hass!, resolved);
      }
      await setTemperature(this.hass!, resolved, event.detail);
    });
  }

  private async _handleBoost() {
    if (!this.hass) return;
    await this._withPending(() => triggerBoost(this.hass!, this._resolvedConfig()));
  }

  private async _toggleFanOnly() {
    if (!this.hass) return;
    const resolved = this._resolvedConfig();
    const view = buildCardViewState(this.hass, this._config);
    if (view.dry.active) return;
    const enabling = view.operatingState !== "fan";
    await this._withPending(async () => {
      if (enabling) {
        await setFanOnlyMode(this.hass!, resolved, true);
        if (view.boost.active) {
          await cancelBoost(this.hass!, resolved);
        }
      } else {
        await setFanOnlyMode(this.hass!, resolved, false);
      }
      if (enabling && resolved.fan_override_entity) {
        const speed = view.fan.isAuto ? AUTO_FAN_OPTION_VALUE : view.fan.manualValue;
        if (speed) {
          await setFanOverride(this.hass!, resolved, speed);
        }
      }
    });
  }

  private async _handleSwitchMode() {
    if (!this.hass) return;
    await this._withPending(() => cancelDry(this.hass!, this._resolvedConfig()));
  }

  private async _handleBoostCancel() {
    if (!this.hass) return;
    await this._withPending(() => cancelBoost(this.hass!, this._resolvedConfig()));
  }

  private async _toggleFanAuto() {
    if (!this.hass) return;
    const resolved = this._resolvedConfig();
    const view = buildCardViewState(this.hass, this._config);
    if (view.boost.active) return;
    await this._withPending(() => setFanAuto(this.hass!, resolved, !view.fan.isAuto));
  }

  private _openShutoffEditor() {
    if (!this.hass) return;
    const view = buildCardViewState(this.hass, this._config);
    if (!view.shutoff.available || !view.shutoff.backendReady) return;
    this._shutoffEditHadActive = view.shutoff.active;
    this._shutoffEditExpiresMs = view.shutoff.expiresAtMs;
    if (view.shutoff.active && view.shutoff.expiresAtMs !== null) {
      const remainMs = remainingMsFromExpiry(view.shutoff.expiresAtMs);
      this._shutoffDraftMinutes = roundRemainingToSelectableMinutes(remainMs);
    } else {
      this._shutoffDraftMinutes = 0;
    }
    this._shutoffUi = "setting";
  }

  private _handleShutoffDraftChange(event: CustomEvent<{ minutes: number }>) {
    this._shutoffDraftMinutes = event.detail.minutes;
  }

  private _handleShutoffDraftRelease() {
    this._shutoffUi = "confirm";
  }

  private async _handleShutoffConfirm() {
    if (!this.hass) return;
    const view = buildCardViewState(this.hass, this._config);
    if (
      !isVirtualClimateActiveForShutoff({
        climateOn: view.climate.isOn,
        dryActive: view.dry.active,
        operatingState: view.operatingState,
      })
    ) {
      this._resetShutoffUi();
      return;
    }
    if (this._shutoffEditHadActive && !view.shutoff.active) {
      this._resetShutoffUi();
      return;
    }
    const resolved = this._resolvedConfig();
    const minutes = this._shutoffDraftMinutes;
    await this._withPending(async () => {
      await confirmShutoffTimer(this.hass!, resolved, minutes);
      if (minutes >= 5) {
        this._shutoffOptimisticExpiresMs = Date.now() + durationMsFromMinutes(minutes);
      }
      this._resetShutoffUi();
    });
  }

  private _handleShutoffCancelSetup() {
    this._resetShutoffUi();
  }

  private async _handleShutoffRemove() {
    if (!this.hass) return;
    const resolved = this._resolvedConfig();
    await this._withPending(async () => {
      await cancelShutoffTimer(this.hass!, resolved);
      this._shutoffOptimisticExpiresMs = null;
      this._resetShutoffUi();
    });
  }

  private async _handleFanSelect(event: CustomEvent<{ value: string }>) {
    if (!this.hass || !event.detail?.value) return;
    const view = buildCardViewState(this.hass, this._config);
    if (view.boost.active) return;
    const resolved = this._resolvedConfig();
    await this._withPending(async () => {
      if (view.fan.isAuto && resolved.fan_auto_entity) {
        await setFanAuto(this.hass!, resolved, false);
      }
      await setFanOverride(this.hass!, resolved, event.detail.value);
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "two-state-thermostat": TwoStageThermostatCard;
  }
}

window.customCards = window.customCards ?? [];
const existingIndex = window.customCards.findIndex((entry) => entry.type === CARD_TYPE);
const cardEntry = {
  type: CARD_TYPE,
  name: CARD_NAME,
  description: "A dual-range climate card with staged Boost and Maintain feedback.",
  preview: true,
  documentationURL: DOCUMENTATION_URL,
  getEntitySuggestion(hass: HomeAssistant, entityId: string) {
    if (!isCompatibleClimateEntity(hass, entityId)) return null;
    return {
      config: {
        type: `custom:${CARD_TYPE}`,
        entity: entityId,
      },
    };
  },
};

if (existingIndex >= 0) {
  window.customCards[existingIndex] = cardEntry;
} else {
  window.customCards.push(cardEntry);
}

console.info(
  `%c ${CARD_NAME} %c v${CARD_VERSION} `,
  "color: white; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: white; font-weight: 700;",
);
