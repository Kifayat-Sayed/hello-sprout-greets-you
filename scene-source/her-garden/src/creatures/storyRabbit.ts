import { EXPERIENCE_CONFIG } from "../../../../src/config/experienceConfig.js";

const RABBIT_CONFIG = EXPERIENCE_CONFIG.rabbit;

export const STORY_RABBIT_T0 = 0.07;
export const STORY_RABBIT_APPROACH_RADIUS = RABBIT_CONFIG.approachRadius;
export const STORY_RABBIT_INTERACTION_DISTANCE = RABBIT_CONFIG.interactionDistance;
export const STORY_RABBIT_NOTICE_SECONDS = RABBIT_CONFIG.noticingSeconds;
export const STORY_RABBIT_BODY_TURN_DISTANCE = RABBIT_CONFIG.bodyTurnDistance;
export const STORY_RABBIT_RETARGET_ANGLE = RABBIT_CONFIG.faceRetargetAngleRadians;
export const STORY_RABBIT_RETARGET_COOLDOWN = RABBIT_CONFIG.faceRetargetCooldownSeconds;
export const STORY_RABBIT_DIRECTION_SMOOTHING = RABBIT_CONFIG.directionSmoothing;
export const STORY_RABBIT_TAP_RADIUS = RABBIT_CONFIG.tapRadiusPixels;

export const STORY_RABBIT_BEHAVIOURS = {
  WANDERING: "WANDERING",
  NOTICING_VISITOR: "NOTICING_VISITOR",
  WAITING_FOR_INTERACTION: "WAITING_FOR_INTERACTION",
  LETTER_DISCOVERED: "LETTER_DISCOVERED",
} as const;

export function storyRabbitSideOffset(random: number) {
  return 1.1 + random * 0.7
}

export function isStoryRabbitNear(distance: number) {
  return Number.isFinite(distance) && distance < STORY_RABBIT_APPROACH_RADIUS
}

type FaceToFaceInput = {
  distance: number;
  cameraFacingDot: number;
  rabbitFacingDot: number;
  visible: boolean;
  behaviour: string;
};

export function isStoryRabbitFaceToFace({
  distance,
  cameraFacingDot,
  rabbitFacingDot,
  visible,
  behaviour,
}: FaceToFaceInput) {
  const cameraAlignment = Math.cos(
    (RABBIT_CONFIG.cameraFacingAngleDegrees * Math.PI) / 180,
  );
  const rabbitAlignment = Math.cos(
    (RABBIT_CONFIG.rabbitFacingAngleDegrees * Math.PI) / 180,
  );

  return (
    visible &&
    behaviour === STORY_RABBIT_BEHAVIOURS.WAITING_FOR_INTERACTION &&
    distance <= STORY_RABBIT_INTERACTION_DISTANCE &&
    cameraFacingDot >= cameraAlignment &&
    rabbitFacingDot >= rabbitAlignment
  );
}

export function hasStableStoryRabbitInteraction(
  faceToFace: boolean,
  stableSeconds: number,
) {
  return faceToFace && stableSeconds >= RABBIT_CONFIG.stabilitySeconds
}

export function smoothStoryDirection(
  current: number,
  target: number,
  amount: number,
) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * Math.max(0, Math.min(1, amount));
}

export function storyRabbitGuideOpacity(distance: number) {
  if (
    !Number.isFinite(distance) ||
    distance <= RABBIT_CONFIG.directionFadeNearDistance
  ) {
    return 0;
  }

  const span =
    RABBIT_CONFIG.directionFadeFarDistance -
    RABBIT_CONFIG.directionFadeNearDistance;
  const progress = Math.max(
    0,
    Math.min(1, (distance - RABBIT_CONFIG.directionFadeNearDistance) / span),
  );
  return 0.18 + progress * 0.62;
}