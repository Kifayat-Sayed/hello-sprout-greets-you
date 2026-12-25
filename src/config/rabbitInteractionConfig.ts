export const RABBIT_INTERACTION_CONFIG = {
  awarenessRadius: 8,
  interactionRadius: 2.65,
  interactionReleaseRadius: 3.05,
  facingAngleThreshold: 30,
  facingReleaseAngleThreshold: 42,
  rabbitFacingAngleThreshold: 58,
  rabbitFacingReleaseAngleThreshold: 68,
  validationDelayMs: 550,
  releaseGraceMs: 260,
  requireFacingRabbit: true,
  approachBehaviorEnabled: false,
  promptText: "There’s something waiting for you…",
  navigation: {
    worldMarker: {
      maxDistance: 42,
      fadeStartDistance: 3.3,
      fadeEndDistance: 12,
      minOpacity: 0.08,
      maxOpacity: 0.68,
      minScale: 0.52,
      maxScale: 0.9,
    },
    screenEdge: {
      horizontalMarginPx: 30,
      topMarginPx: 136,
      bottomMarginPx: 124,
    },
    environmentalGlow: {
      farIntensity: 0.16,
      nearIntensity: 1.35,
    },
  },
} as const;