import { describe, expect, it } from "vitest";

import {
  getRabbitEdgeArrowPosition,
  isStoryRabbitAware,
  stepStoryRabbitInteraction,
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
    expect(isStoryRabbitAware(STORY_RABBIT_APPROACH_RADIUS - 0.01)).toBe(true);
    expect(isStoryRabbitAware(STORY_RABBIT_APPROACH_RADIUS)).toBe(false);
  });

  it("requires close distance, a steady forward look, and a visible rabbit before inviting interaction", () => {
    const initial = { available: false, candidateSeconds: 0, lossSeconds: 0 };
    const valid = { distance: 2, visitorFacingDot: 1, rabbitFacingDot: 1, visible: true };

    expect(stepStoryRabbitInteraction(initial, { ...valid, visitorFacingDot: -1 }, 0.05).available).toBe(false);
    expect(stepStoryRabbitInteraction(initial, { ...valid, distance: 3 }, 0.05).available).toBe(false);
    expect(stepStoryRabbitInteraction(initial, { ...valid, visible: false }, 0.05).available).toBe(false);
    expect(stepStoryRabbitInteraction(initial, { ...valid, rabbitFacingDot: -1 }, 0.05).available).toBe(false);

    let state = initial;
    for (let frame = 0; frame < 10; frame += 1) {
      state = stepStoryRabbitInteraction(state, valid, 0.05);
    }
    expect(state.available).toBe(false);
    state = stepStoryRabbitInteraction(state, valid, 0.05);
    expect(state.available).toBe(true);
  });

  it("keeps the interaction through a small threshold wobble, then releases it after leaving", () => {
    const active = { available: true, candidateSeconds: 0, lossSeconds: 0 };
    expect(
      stepStoryRabbitInteraction(active, {
        distance: 2.9,
        visitorFacingDot: Math.cos((38 * Math.PI) / 180),
        rabbitFacingDot: 1,
        visible: true,
      }, 0.05).available,
    ).toBe(true);

    let state = active;
    for (let frame = 0; frame < 7; frame += 1) {
      state = stepStoryRabbitInteraction(state, {
        distance: 3.5,
        visitorFacingDot: -1,
        rabbitFacingDot: -1,
        visible: false,
      }, 0.05);
    }
    expect(state.available).toBe(false);
  });

  it("places a projected directional arrow at the correct safe edge", () => {
    const right = getRabbitEdgeArrowPosition({
      ndcX: 0.8,
      ndcY: 0.1,
      behindCamera: false,
      viewportWidth: 400,
      viewportHeight: 800,
      horizontalMargin: 30,
      topMargin: 120,
      bottomMargin: 100,
    });
    expect(right.x).toBeCloseTo(370);
    expect(right.angleDegrees).toBeGreaterThan(45);
    expect(right.angleDegrees).toBeLessThan(135);

    const behind = getRabbitEdgeArrowPosition({
      ndcX: 0.8,
      ndcY: 0.1,
      behindCamera: true,
      viewportWidth: 400,
      viewportHeight: 800,
      horizontalMargin: 30,
      topMargin: 120,
      bottomMargin: 100,
    });
    expect(behind.x).toBeCloseTo(30);
  });

  it("reuses the provided interaction-state buffer for frame updates", () => {
    const state = { available: false, candidateSeconds: 0, lossSeconds: 0 };
    const result = { available: false, candidateSeconds: 0, lossSeconds: 0 };
    const next = stepStoryRabbitInteraction(
      state,
      { distance: 2, visitorFacingDot: 1, rabbitFacingDot: 1, visible: true },
      0.05,
      result,
    );

    expect(next).toBe(result);
    expect(next.candidateSeconds).toBeCloseTo(0.05);
  });
});