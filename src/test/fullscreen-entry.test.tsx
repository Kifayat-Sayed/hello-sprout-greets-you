import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";
import { STORY_CHAPTERS } from "@/routes/index";

describe("gesture-based fullscreen entry", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "fullscreenEnabled");
    Reflect.deleteProperty(document.documentElement, "requestFullscreen");
    Reflect.deleteProperty(document, "fullscreenElement");
    Reflect.deleteProperty(document, "exitFullscreen");
  });

  it("requests fullscreen only when the visitor enters the experience", () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen,
    });

    render(<ExperienceShell chapters={STORY_CHAPTERS} />);
    expect(requestFullscreen).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Enter the Experience" }));
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("experience-app")).toHaveAttribute(
      "data-state",
      "code-sakura",
    );
  });

  it("continues into the story when fullscreen is unavailable", () => {
    const requestFullscreen = vi.fn();
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: false,
    });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen,
    });

    render(<ExperienceShell chapters={STORY_CHAPTERS} />);
    fireEvent.click(screen.getByRole("button", { name: "Enter the Experience" }));

    expect(requestFullscreen).not.toHaveBeenCalled();
    expect(screen.getByTestId("experience-app")).toHaveAttribute(
      "data-state",
      "code-sakura",
    );
  });

  it("exits fullscreen on Escape and restores the entry control", () => {
    let activeElement: Element | null = null;
    const updateFullscreen = (value: Element | null) => {
      activeElement = value;
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value: activeElement,
      });
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    const requestFullscreen = vi.fn(() => {
      updateFullscreen(document.documentElement);
      return Promise.resolve();
    });
    const exitFullscreen = vi.fn(() => {
      updateFullscreen(null);
      return Promise.resolve();
    });
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: null,
    });
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: exitFullscreen,
    });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen,
    });

    render(<ExperienceShell chapters={STORY_CHAPTERS} />);
    fireEvent.click(screen.getByRole("button", { name: "Enter the Experience" }));
    expect(screen.getByRole("button", { name: "Exit fullscreen" })).toBeVisible();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Enter fullscreen" })).toBeVisible();
  });

  it("lets the embedded Garden exit the story’s fullscreen mode on Escape", () => {
    const updateFullscreen = (value: Element | null) => {
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        value,
      });
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    const requestFullscreen = vi.fn(() => {
      updateFullscreen(document.documentElement);
      return Promise.resolve();
    });
    const exitFullscreen = vi.fn(() => {
      updateFullscreen(null);
      return Promise.resolve();
    });
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      value: null,
    });
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      value: exitFullscreen,
    });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen,
    });

    render(<ExperienceShell chapters={STORY_CHAPTERS} />);
    fireEvent.click(screen.getByRole("button", { name: "Enter the Experience" }));
    const sakura = screen.getByTitle<HTMLIFrameElement>("Code Sakura");
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          source: sakura.contentWindow,
          data: { type: "story:sakura-complete" },
        }),
      );
    });
    const garden = screen.getByTitle<HTMLIFrameElement>("Her Garden");

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          source: garden.contentWindow,
          data: { type: "story:fullscreen-exit" },
        }),
      );
    });

    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Enter fullscreen" })).toBeVisible();
  });
});