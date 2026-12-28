export const PETAL_PORTAL_CONFIG = {
  revealDelayMs: 4000,
  formationDelayMs: 1250,
  invitationDelayMs: 2850,
  navigationTransitionMs: 1050,
} as const;

export type PetalPortalStage = "awakening" | "forming" | "invitation";

export function getPetalPortalStage(
  elapsedMs: number,
  prefersReducedMotion = false,
): PetalPortalStage {
  if (prefersReducedMotion) return "invitation";
  if (elapsedMs >= PETAL_PORTAL_CONFIG.invitationDelayMs) return "invitation";
  if (elapsedMs >= PETAL_PORTAL_CONFIG.formationDelayMs) return "forming";
  return "awakening";
}