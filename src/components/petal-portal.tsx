import { useEffect, useRef, useState, type CSSProperties } from "react";

import {
  getPetalPortalStage,
  PETAL_PORTAL_CONFIG,
  type PetalPortalStage,
} from "@/config/petalPortalConfig";

type PetalPortalProps = {
  onEnterMahinoor: () => void;
};

const LOOSE_PETALS = [
  { x: -72, y: -76, rotation: -42 },
  { x: -44, y: -108, rotation: 28 },
  { x: -12, y: -126, rotation: 62 },
  { x: 28, y: -112, rotation: -18 },
  { x: 66, y: -82, rotation: 46 },
  { x: 83, y: -42, rotation: -64 },
  { x: -84, y: -36, rotation: 21 },
  { x: 44, y: -134, rotation: 74 },
];

export function PetalPortal({ onEnterMahinoor }: PetalPortalProps) {
  const [stage, setStage] = useState<PetalPortalStage>("awakening");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isEntering, setIsEntering] = useState(false);
  const navigationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setPrefersReducedMotion(preference.matches);
    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => preference.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setStage("invitation");
      return;
    }

    setStage("awakening");
    const formationTimer = window.setTimeout(
      () => setStage(getPetalPortalStage(PETAL_PORTAL_CONFIG.formationDelayMs)),
      PETAL_PORTAL_CONFIG.formationDelayMs,
    );
    const invitationTimer = window.setTimeout(
      () => setStage(getPetalPortalStage(PETAL_PORTAL_CONFIG.invitationDelayMs)),
      PETAL_PORTAL_CONFIG.invitationDelayMs,
    );
    return () => {
      window.clearTimeout(formationTimer);
      window.clearTimeout(invitationTimer);
    };
  }, [prefersReducedMotion]);

  useEffect(() => () => {
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current);
    }
  }, []);

  const enterMahinoor = () => {
    if (isEntering) return;
    setIsEntering(true);
    if (prefersReducedMotion) {
      onEnterMahinoor();
      return;
    }
    navigationTimerRef.current = window.setTimeout(
      onEnterMahinoor,
      PETAL_PORTAL_CONFIG.navigationTransitionMs,
    );
  };

  return (
    <section
      aria-label="The Petal Portal"
      className={`story-petal-portal${isEntering ? " is-entering" : ""}`}
      data-stage={stage}
      data-testid="petal-portal"
    >
      <div className="story-petal-portal__gate-wrap">
        <div className="story-petal-portal__loose-petals" aria-hidden="true">
          {LOOSE_PETALS.map((petal, index) => (
            <span
              key={index}
              style={{
                "--portal-petal-x": `${petal.x}px`,
                "--portal-petal-y": `${petal.y}px`,
                "--portal-petal-rotation": `${petal.rotation}deg`,
                "--portal-petal-delay": `${index * 95}ms`,
              } as CSSProperties}
            />
          ))}
        </div>
        <svg
          className="story-petal-portal__trail"
          viewBox="0 0 280 280"
          aria-hidden="true"
        >
          <path d="M43 235 C63 193 111 210 128 168 S155 105 177 81" />
        </svg>
        <button
          aria-label="Enter the Petal Portal to MAHINOOR"
          className="story-petal-portal__gate"
          disabled={isEntering}
          onClick={enterMahinoor}
          type="button"
        >
          <svg
            className="story-petal-portal__ring"
            viewBox="0 0 280 280"
            aria-hidden="true"
          >
            <circle className="story-petal-portal__outer-edge" cx="140" cy="140" r="122" />
            <circle className="story-petal-portal__inner-edge" cx="140" cy="140" r="101" />
            {Array.from({ length: 16 }, (_, index) => (
              <g
                className={`story-petal-portal__petal${index % 2 === 0 ? " is-blush" : " is-gold"}`}
                key={index}
                transform={`rotate(${index * 22.5} 140 140)`}
              >
                <path d="M140 17 C157 39 158 57 140 77 C122 57 123 39 140 17Z" />
                <path className="story-petal-portal__petal-vein" d="M140 27 C143 43 143 57 140 69" />
              </g>
            ))}
            <circle className="story-petal-portal__orbit" cx="140" cy="140" r="88" />
            <circle className="story-petal-portal__spark" cx="140" cy="39" r="2.4" />
            <circle className="story-petal-portal__spark" cx="239" cy="140" r="1.7" />
            <circle className="story-petal-portal__spark" cx="140" cy="241" r="2" />
            <circle className="story-petal-portal__spark" cx="41" cy="140" r="1.7" />
          </svg>
          <span className="story-petal-portal__disc" aria-hidden="true">
            <span className="story-petal-portal__disc-label">
              <span className="story-petal-portal__disc-mark">✳</span>
            </span>
          </span>
          <span className="sr-only">Enter the Petal Portal to MAHINOOR</span>
        </button>
        <svg
          className="story-petal-portal__butterfly"
          viewBox="0 0 36 32"
          aria-hidden="true"
        >
          <path className="story-petal-portal__wing" d="M17 15 C10 1 1 2 3 12 C5 18 11 19 17 17Z" />
          <path className="story-petal-portal__wing" d="M19 15 C26 1 35 2 33 12 C31 18 25 19 19 17Z" />
          <path className="story-petal-portal__wing story-petal-portal__wing--lower" d="M17 17 C8 15 7 23 14 25 L18 20Z" />
          <path className="story-petal-portal__wing story-petal-portal__wing--lower" d="M19 17 C28 15 29 23 22 25 L18 20Z" />
          <path className="story-petal-portal__body" d="M18 11 C16 16 17 21 18 23 C19 21 20 16 18 11Z" />
          <path className="story-petal-portal__antenna" d="M18 12 C14 7 12 7 11 5 M18 12 C22 7 24 7 25 5" />
        </svg>
      </div>

      <div
        aria-hidden={stage !== "invitation"}
        aria-live="polite"
        className="story-petal-portal__copy"
      >
        <p className="story-petal-portal__line story-petal-portal__line--first">
          Some stories bloom...
        </p>
        <p className="story-petal-portal__line story-petal-portal__line--second">
          Some become songs.
        </p>
        <p className="story-petal-portal__line story-petal-portal__line--third">
          And there’s one more little world waiting for you.
        </p>
        <h2 className="story-petal-portal__brand">MAHINOOR</h2>
        <p className="story-petal-portal__tagline">A Little Universe of Music</p>
        <span className="story-petal-portal__hint">Touch the flower ring to step inside</span>
      </div>

      <div className="story-petal-portal__sunset" aria-hidden="true" />
    </section>
  );
}