import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";
import { FINAL_MESSAGE_CONFIG } from "@/config/finalMessageConfig.js";
import { STORY_CHAPTERS } from "@/routes/index";

describe("the final flower presentation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reveals the editable title and message only after the flower finishes and settles", () => {
    const { container } = render(<ExperienceShell chapters={STORY_CHAPTERS} />);
    fireEvent.click(screen.getByRole("button", { name: "Enter the Experience" }));

    const send = (title: string, type: string) => {
      const frame = screen.getByTitle<HTMLIFrameElement>(title);
      act(() => {
        window.dispatchEvent(
          new MessageEvent("message", {
            origin: window.location.origin,
            source: frame.contentWindow,
            data: { type },
          }),
        );
      });
    };

    send("Code Sakura", "story:sakura-complete");
    send("Her Garden", "story:garden-ready");
    send("Her Garden", "story:rabbit-ready");
    fireEvent.click(screen.getByRole("button", { name: "Press E or tap the rabbit" }));

    const fireAnimation = (target: HTMLElement, animationName: string) => {
      const event = new Event("animationend", { bubbles: true });
      Object.defineProperty(event, "animationName", { value: animationName });
      act(() => target.dispatchEvent(event));
    };

    const letter = container.querySelector<HTMLElement>(".story-letter-paper");
    expect(letter).not.toBeNull();
    if (!letter) return;
    fireAnimation(letter, "story-letter-unfold");

    const signature = container.querySelector<HTMLElement>(".story-letter-signature");
    expect(signature).not.toBeNull();
    if (!signature) return;
    fireAnimation(signature, "story-letter-line");
    fireEvent.click(screen.getByRole("button", { name: /There’s more waiting for you/ }));

    const closingLetter = container.querySelector<HTMLElement>(".story-letter-paper");
    expect(closingLetter).not.toBeNull();
    if (!closingLetter) return;
    fireAnimation(closingLetter, "story-letter-close");
    send("Love Words Flower", "story:flower-ready");
    expect(screen.queryByTestId("final-presentation")).toBeNull();

    send("Love Words Flower", "story:flower-complete");
    expect(screen.queryByTestId("final-presentation")).toBeNull();
    act(() => vi.advanceTimersByTime(650));

    expect(screen.getByRole("heading", { name: "Sapovnela" })).toBeVisible();
    expect(screen.getByText(FINAL_MESSAGE_CONFIG.message)).toBeVisible();
  });
});