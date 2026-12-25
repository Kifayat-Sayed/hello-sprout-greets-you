import { describe, expect, it } from "vitest";

import {
  hasStableStoryRabbitInteraction,
  isStoryRabbitNear,
  isStoryRabbitFaceToFace,
  STORY_RABBIT_BEHAVIOURS,
  STORY_RABBIT_APPROACH_RADIUS,
  STORY_RABBIT_T0,
  smoothStoryDirection,
  storyRabbitGuideOpacity,
  storyRabbitSideOffset,
} from "../../scene-source/her-garden/src/creatures/storyRabbit";

describe("story rabbit discovery", () => {
  it("keeps the rabbit on the garden path and discoverable only when visitors approach", () => {
    expect(STORY_RABBIT_T0).toBeGreaterThan(0);
    expect(STORY_RABBIT_T0).toBeLessThan(0.1);
    expect(storyRabbitSideOffset(0)).toBeCloseTo(1.1);
    expect(storyRabbitSideOffset(1)).toBeCloseTo(1.8);
    expect(isStoryRabbitNear(STORY_RABBIT_APPROACH_RADIUS - 0.01)).toBe(true);
    expect(isStoryRabbitNear(STORY_RABBIT_APPROACH_RADIUS)).toBe(false);
  });

  it("requires a close, visible, face-to-face, settled rabbit before inviting interaction", () => {
    const aligned = {
      distance: 2.4,
      cameraFacingDot: 1,
      rabbitFacingDot: 1,
      visible: true,
      behaviour: STORY_RABBIT_BEHAVIOURS.WAITING_FOR_INTERACTION,
    };

    expect(isStoryRabbitFaceToFace(aligned)).toBe(true);
    expect(isStoryRabbitFaceToFace({ ...aligned, distance: 3 })).toBe(false);
    expect(isStoryRabbitFaceToFace({ ...aligned, cameraFacingDot: 0 })).toBe(false);
    expect(isStoryRabbitFaceToFace({ ...aligned, rabbitFacingDot: 0 })).toBe(false);
    expect(isStoryRabbitFaceToFace({ ...aligned, visible: false })).toBe(false);
    expect(
      isStoryRabbitFaceToFace({
        ...aligned,
        behaviour: STORY_RABBIT_BEHAVIOURS.NOTICING_VISITOR,
      }),
    ).toBe(false);
  });

  it("waits for the configured stable face-to-face interval", () => {
    expect(hasStableStoryRabbitInteraction(true, 0.84)).toBe(false);
    expect(hasStableStoryRabbitInteraction(true, 0.85)).toBe(true);
    expect(hasStableStoryRabbitInteraction(false, 2)).toBe(false);
  });

  it("smooths directional guidance across the shortest turn, including behind the visitor", () => {
    const halfway = smoothStoryDirection(3.1, -3.1, 0.5);
    expect(Math.abs(halfway)).toBeCloseTo(Math.PI, 1);
    expect(smoothStoryDirection(0, Math.PI, 0.5)).toBeCloseTo(Math.PI / 2);
  });

  it("fades directional guidance as the visitor reaches the rabbit", () => {
    expect(storyRabbitGuideOpacity(2.8)).toBe(0);
    expect(storyRabbitGuideOpacity(6)).toBeGreaterThan(0);
    expect(storyRabbitGuideOpacity(13)).toBeGreaterThan(
      storyRabbitGuideOpacity(6),
    );
  });
});