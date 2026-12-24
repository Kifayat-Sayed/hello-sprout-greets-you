import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";

describe("chapter navigation", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("advances to the next chapter after its transition", () => {
    vi.useFakeTimers();
    render(<ExperienceShell />);

    fireEvent.click(
      screen.getByRole("button", { name: "Enter the experience" }),
    );
    expect(
      screen.getByRole("heading", { name: "I Miss You Universe" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next chapter" }));
    act(() => {
      vi.advanceTimersByTime(420);
    });

    expect(
      screen.getByRole("heading", { name: "Code Sakura" }),
    ).toBeInTheDocument();
  });
});