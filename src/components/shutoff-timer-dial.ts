import { LitElement, css, html, nothing, svg } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { ARC_END_ANGLE, ARC_START_ANGLE, ARC_SWEEP } from "../constants";
import {
  SHUTOFF_MAX_MINUTES,
  angleForShutoffMinutes,
  formatShutoffDuration,
  shutoffMinutesFromAngle,
  snapShutoffMinutes,
} from "../shutoff-timer";
import { clampAngleToArc, getStateLabelTone } from "../state";
import { dialStyles } from "../styles";
import type { OperatingStateKey } from "../types";

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const angle = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polar(cx, cy, r, startAngle);
  const end = polar(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function pointerAngle(svg: SVGSVGElement, clientX: number, clientY: number): number {
  const rect = svg.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 200;
  const y = ((clientY - rect.top) / rect.height) * 200;
  const angleDeg = (Math.atan2(y - 100, x - 100) * 180) / Math.PI;
  return clampAngleToArc(angleDeg);
}

export type ShutoffDialPhase = "setting" | "confirm";

@customElement("shutoff-timer-dial")
export class ShutoffTimerDial extends LitElement {
  @property({ type: Number }) minutes = 0;
  @property({ attribute: false }) phase: ShutoffDialPhase = "setting";
  @property({ attribute: false }) operatingState: OperatingStateKey = "unknown";
  @property({ type: Boolean }) showRemove = false;
  @property({ type: Boolean }) disabled = false;

  @state() private _dragging = false;

  static styles = [
    dialStyles,
    css`
      .arc-selected {
        fill: none;
        stroke-width: 7;
        stroke-linecap: round;
      }

      .arc-selected.heat {
        stroke: var(--tst-heat-color, #e53935);
      }
      .arc-selected.cool {
        stroke: var(--tst-cool-color, #1e88e5);
      }
      .arc-selected.fan {
        stroke: var(--tst-fan-color, #26a69a);
      }
      .arc-selected.dry {
        stroke: var(--tst-dry-color, #fdd835);
      }
      .arc-selected.neutral {
        stroke: var(--primary-color, #03a9f4);
      }

      .hour-label {
        fill: var(--secondary-text-color, #9e9e9e);
        font-size: 8px;
        text-anchor: middle;
        dominant-baseline: middle;
        user-select: none;
      }

      .hint {
        margin-top: 0.35rem;
        color: var(--secondary-text-color, #9e9e9e);
        font-size: 0.78rem;
      }

      .center {
        pointer-events: none;
      }

      .timer-actions {
        pointer-events: auto;
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        align-items: center;
        width: 100%;
        margin-top: 0.35rem;
      }

      .timer-actions button {
        font: inherit;
        cursor: pointer;
        border-radius: 999px;
        border: 1px solid transparent;
        padding: 0.45rem 0.85rem;
        background: transparent;
        color: var(--primary-text-color, #fff);
      }

      .timer-actions .confirm {
        background: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
        border-color: transparent;
        min-width: 8.5rem;
      }

      .timer-actions .confirm:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .timer-actions .cancel {
        color: var(--secondary-text-color, #9e9e9e);
      }

      .timer-actions .remove {
        color: var(--error-color, #f44336);
        font-size: 0.82rem;
      }
    `,
  ];

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._endDrag(false);
  }

  private get accentClass(): string {
    const tone = getStateLabelTone(this.operatingState);
    if (tone === "heat" || tone === "cool" || tone === "fan" || tone === "dry") {
      return tone;
    }
    return "neutral";
  }

  private get canConfirm(): boolean {
    return snapShutoffMinutes(this.minutes) >= 5;
  }

  private get showConfirmActions(): boolean {
    return this.phase === "confirm" && !this._dragging;
  }

  render() {
    const cx = 100;
    const cy = 100;
    const r = 78;
    const trackPath = describeArc(cx, cy, r, ARC_START_ANGLE, ARC_END_ANGLE);
    const selectedEnd = angleForShutoffMinutes(this.minutes);
    const selectedPath =
      this.minutes > 0 ? describeArc(cx, cy, r, ARC_START_ANGLE, selectedEnd) : null;
    const handle = polar(cx, cy, r, selectedEnd);
    const labelClass = this.accentClass;

    return html`
      <div class="dial-wrap ${labelClass === "fan" ? "fan" : ""}">
        <svg
          viewBox="0 0 200 200"
          aria-hidden=${this.phase === "confirm" ? "true" : "false"}
          role=${this.phase === "setting" ? "slider" : "none"}
          aria-valuemin="0"
          aria-valuemax=${SHUTOFF_MAX_MINUTES}
          aria-valuenow=${this.minutes}
          aria-label="Shutoff timer duration"
          @pointerdown=${this._onPointerDown}
        >
          <path class="track" d=${trackPath}></path>
          ${
            selectedPath
              ? svg`<path class="arc-selected ${labelClass}" d=${selectedPath}></path>`
              : nothing
          }
          ${this._hourLabels(cx, cy, r + 14)}
          <circle
            class="knob-hit dragging"
            cx=${handle.x}
            cy=${handle.y}
            r="14"
          ></circle>
          <circle
            class="knob ${labelClass}"
            cx=${handle.x}
            cy=${handle.y}
            r="7"
          ></circle>
        </svg>
        <div class="center">
          <div class="state-label ${labelClass}">Set timer</div>
          <div
            class="temperature"
            aria-label="Duration ${formatShutoffDuration(this.minutes)}"
          >
            <span class="temp-int">${formatShutoffDuration(this.minutes)}</span>
          </div>
          <div class="humidity">hours : minutes</div>
          ${
            !this.showConfirmActions
              ? html`<div class="hint">Drag to set timer</div>`
              : html`
                  <div class="timer-actions">
                    <button
                      class="confirm"
                      type="button"
                      ?disabled=${this.disabled || !this.canConfirm}
                      @click=${this._confirm}
                    >
                      Confirm timer
                    </button>
                    <button
                      class="cancel"
                      type="button"
                      ?disabled=${this.disabled}
                      @click=${this._cancelSetup}
                    >
                      Cancel
                    </button>
                    ${
                      this.showRemove
                        ? html`
                            <button
                              class="remove"
                              type="button"
                              ?disabled=${this.disabled}
                              @click=${this._removeTimer}
                            >
                              Remove timer
                            </button>
                          `
                        : nothing
                    }
                  </div>
                `
          }
        </div>
      </div>
    `;
  }

  private _hourLabels(cx: number, cy: number, r: number) {
    const labels = [];
    for (let hour = 0; hour <= 8; hour += 1) {
      const angle = ARC_START_ANGLE + (hour / 8) * ARC_SWEEP;
      const pos = polar(cx, cy, r, angle);
      labels.push(svg`<text class="hour-label" x=${pos.x} y=${pos.y}>${hour}h</text>`);
    }
    return labels;
  }

  private _onPointerDown(event: PointerEvent) {
    if (this.disabled) return;
    const path = event.composedPath();
    const svgEl = path.find((node) => node instanceof SVGSVGElement) as
      SVGSVGElement | undefined;
    if (!svgEl) return;
    event.preventDefault();
    this._dragging = true;
    if (typeof svgEl.setPointerCapture === "function") {
      svgEl.setPointerCapture(event.pointerId);
    }
    this._setMinutesFromPointer(svgEl, event.clientX, event.clientY);
    const move = (ev: PointerEvent) => this._onPointerMove(ev, svgEl);
    const up = (ev: PointerEvent) => this._onPointerUp(ev, svgEl, move, up);
    svgEl.addEventListener("pointermove", move);
    svgEl.addEventListener("pointerup", up);
    svgEl.addEventListener("pointercancel", up);
  }

  private _onPointerMove(event: PointerEvent, svgEl: SVGSVGElement) {
    if (!this._dragging) return;
    this._setMinutesFromPointer(svgEl, event.clientX, event.clientY);
  }

  private _onPointerUp(
    event: PointerEvent,
    svgEl: SVGSVGElement,
    move: (ev: PointerEvent) => void,
    up: (ev: PointerEvent) => void,
  ) {
    if (!this._dragging) return;
    this._dragging = false;
    if (typeof svgEl.releasePointerCapture === "function") {
      svgEl.releasePointerCapture(event.pointerId);
    }
    svgEl.removeEventListener("pointermove", move);
    svgEl.removeEventListener("pointerup", up);
    svgEl.removeEventListener("pointercancel", up);
    this.dispatchEvent(
      new CustomEvent("shutoff-duration-release", { bubbles: true, composed: true }),
    );
  }

  private _endDrag(_emit: boolean) {
    this._dragging = false;
  }

  private _setMinutesFromPointer(
    svgEl: SVGSVGElement,
    clientX: number,
    clientY: number,
  ) {
    const angle = pointerAngle(svgEl, clientX, clientY);
    const minutes = shutoffMinutesFromAngle(angle);
    this._emitMinutes(minutes);
  }

  private _emitMinutes(minutes: number) {
    this.dispatchEvent(
      new CustomEvent("shutoff-duration-change", {
        bubbles: true,
        composed: true,
        detail: { minutes: snapShutoffMinutes(minutes) },
      }),
    );
  }

  private _confirm() {
    this.dispatchEvent(
      new CustomEvent("shutoff-confirm", { bubbles: true, composed: true }),
    );
  }

  private _cancelSetup() {
    this.dispatchEvent(
      new CustomEvent("shutoff-cancel-setup", { bubbles: true, composed: true }),
    );
  }

  private _removeTimer() {
    this.dispatchEvent(
      new CustomEvent("shutoff-remove", { bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "shutoff-timer-dial": ShutoffTimerDial;
  }
}
