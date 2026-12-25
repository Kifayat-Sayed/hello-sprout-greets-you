import { describe, expect, it } from "vitest";

import {
  isStoryRabbitNear,
  STORY_RABBIT_APPROACH_RADIUS,
  STORY_RABBIT_T0,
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
});