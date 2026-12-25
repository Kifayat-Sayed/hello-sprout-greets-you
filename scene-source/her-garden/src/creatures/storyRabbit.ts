export const STORY_RABBIT_T0 = 0.07
export const STORY_RABBIT_APPROACH_RADIUS = 4.8

export function storyRabbitSideOffset(random: number) {
  return 1.1 + random * 0.7
}

export function isStoryRabbitNear(distance: number) {
  return distance < STORY_RABBIT_APPROACH_RADIUS
}