import { LitElement, html, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { cardStyles } from "../styles";

@customElement("timer-button")
export class TimerButton extends LitElement {
  @property({ type: Boolean }) active = false;
  @property({ type: Boolean }) disabled = false;
  @property({ type: String }) title = "Shutoff timer";
  /** H:MM remaining while shutoff is armed */
  @property({ type: String }) countdown: string | null = null;

  static styles = [cardStyles];

  render() {
    const showCountdown = this.active && this.countdown;
    const ariaLabel = showCountdown
      ? `Shutoff in ${this.countdown}. Edit timer`
      : this.active
        ? "Edit shutoff timer"
        : "Set shutoff timer";

    return html`
      <button
        class="timer-button ${this.active ? "active" : ""} ${showCountdown ? "armed" : ""}"
        type="button"
        ?disabled=${this.disabled}
        aria-label=${ariaLabel}
        aria-pressed=${this.active ? "true" : "false"}
        title=${this.title}
        @click=${this._handleClick}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 20a8 8 0 1 0-8-8 8 8 0 0 0 8 8m0 2a10 10 0 1 1 10-10 10 10 0 0 1-10 10m-.25-10h1.5v4.25l3.5 2.08-.75 1.23L11.25 16V12Z"
          />
        </svg>
        ${
          showCountdown
            ? html`
                <span class="timer-countdown" aria-hidden="true"
                  >${this.countdown}</span
                >
              `
            : nothing
        }
      </button>
    `;
  }

  private _handleClick() {
    this.dispatchEvent(
      new CustomEvent("timer-press", { bubbles: true, composed: true }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "timer-button": TimerButton;
  }
}
