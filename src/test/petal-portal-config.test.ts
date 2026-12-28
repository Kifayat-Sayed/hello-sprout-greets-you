import { describe, expect, it } from "vitest";

import {
  getPetalPortalStage,
  PETAL_PORTAL_CONFIG,
} from "@/config/petalPortalConfig";

describe("Petal Portal timing", () => {
  it("keeps the Sapovnela pause within the requested three-to-five seconds", () => {
    expect(PETAL_PORTAL_CONFIG.revealDelayMs).toBeGreaterThanOrEqual(3000);
    expect(PETAL_PORTAL_CONFIG.revealDelayMs).toBeLessThanOrEqual(5000);
  });

  it("moves from awakening to formation to the music invitation", () => {
    expect(getPetalPortalStage(0)).toBe("awakening");
    expect(getPetalPortalStage(PETAL_PORTAL_CONFIG.formationDelayMs)).toBe("forming");
    expect(getPetalPortalStage(PETAL_PORTAL_CONFIG.invitationDelayMs)).toBe("invitation");
  });

  it("shows the invitation immediately for visitors who prefer reduced motion", () => {
    expect(getPetalPortalStage(0, true)).toBe("invitation");
  });
});