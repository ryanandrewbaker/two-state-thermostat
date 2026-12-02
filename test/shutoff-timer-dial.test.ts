import { describe, expect, it } from "vitest";
import type { ShutoffTimerDial } from "../src/components/shutoff-timer-dial";
import "../src/components/shutoff-timer-dial";

describe("shutoff timer dial interaction", () => {
  async function mountDial(phase: "setting" | "confirm", minutes = 60) {
    const dial = document.createElement("shutoff-timer-dial") as ShutoffTimerDial;
    dial.phase = phase;
    dial.minutes = minutes;
    document.body.appendChild(dial);
    await dial.updateComplete;
    return dial;
  }

  it("shows confirmation actions on release in confirm phase", async () => {
    const dial = await mountDial("confirm", 30);
    expect(dial.shadowRoot?.querySelector(".timer-actions")).not.toBeNull();
    dial.remove();
  });

  it("allows pointer interaction in confirm phase (re-drag without locking)", async () => {
    const dial = await mountDial("confirm", 45);
    const svg = dial.shadowRoot?.querySelector("svg");
    expect(svg).not.toBeNull();
    svg!.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        composed: true,
        clientX: 160,
        clientY: 80,
      }),
    );
    await dial.updateComplete;
    expect(dial.shadowRoot?.querySelector(".timer-actions")).toBeNull();
    dial.remove();
  });
});
