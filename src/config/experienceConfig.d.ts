export const EXPERIENCE_CONFIG: {
  readonly fullscreen: {
    readonly enabled: boolean;
  };
  readonly rabbit: {
    readonly approachRadius: number;
    readonly interactionDistance: number;
    readonly cameraFacingAngleDegrees: number;
    readonly rabbitFacingAngleDegrees: number;
    readonly stabilitySeconds: number;
    readonly noticingSeconds: number;
    readonly bodyTurnDistance: number;
    readonly faceRetargetAngleRadians: number;
    readonly faceRetargetCooldownSeconds: number;
    readonly directionFadeNearDistance: number;
    readonly directionFadeFarDistance: number;
    readonly directionSmoothing: number;
    readonly tapRadiusPixels: number;
  };
  readonly final: {
    readonly settleDelayMs: number;
  };
};