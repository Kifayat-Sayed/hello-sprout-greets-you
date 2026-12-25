import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent as ReactAnimationEvent,
  type CSSProperties,
  type TransitionEvent as ReactTransitionEvent,
} from "react";
import { Maximize2, Minimize2, Volume2, VolumeX } from "lucide-react";

import { EXPERIENCE_AUDIO } from "@/config/experienceAudio";
import { EXPERIENCE_CONFIG } from "@/config/experienceConfig.js";
import { FINAL_MESSAGE_CONFIG } from "@/config/finalMessageConfig.js";
import { LETTER_CONFIG } from "@/config/letterConfig";
import {
  EXPERIENCE_STATES,
  transitionExperience,
  type ExperienceEvent,
  type ExperienceState,
  type StoryChapter,
  type StoryChapterId,
} from "@/lib/story";

type ExperienceShellProps = {
  chapters: readonly StoryChapter[];
};

const GARDEN_STATES = new Set<ExperienceState>([
  EXPERIENCE_STATES.HER_GARDEN,
  EXPERIENCE_STATES.RABBIT_DISCOVERY,
  EXPERIENCE_STATES.LETTER_OPENING,
  EXPERIENCE_STATES.LETTER_READING,
  EXPERIENCE_STATES.LETTER_CLOSING,
]);
const SCENE_RETIRE_FALLBACK_MS = 1500;

function sceneRetireDelay() {
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return prefersReducedMotion ? 20 : SCENE_RETIRE_FALLBACK_MS;
}

function chapterForState(state: ExperienceState): StoryChapterId {
  if (GARDEN_STATES.has(state)) return "her-garden";
  if (
    state === EXPERIENCE_STATES.LOVE_WORDS_FLOWER ||
    state === EXPERIENCE_STATES.COMPLETED
  ) {
    return "love-words-flower";
  }
  return "code-sakura";
}

function messageType(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const type = (data as Record<string, unknown>)["type"];
  return typeof type === "string" ? type : null;
}

function isLetterState(state: ExperienceState) {
  return (
    state === EXPERIENCE_STATES.LETTER_OPENING ||
    state === EXPERIENCE_STATES.LETTER_READING ||
    state === EXPERIENCE_STATES.LETTER_CLOSING
  );
}

export function ExperienceShell({ chapters }: ExperienceShellProps) {
  const [state, setState] = useState<ExperienceState>(
    EXPERIENCE_STATES.CODE_SAKURA,
  );
  const [started, setStarted] = useState(false);
  const [gardenReady, setGardenReady] = useState(false);
  const [sakuraLeaving, setSakuraLeaving] = useState(false);
  const [gardenLeaving, setGardenLeaving] = useState(false);
  const [muted, setMuted] = useState(false);
  const [letterTextReady, setLetterTextReady] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [finaleReady, setFinaleReady] = useState(false);
  const stateRef = useRef<ExperienceState>(EXPERIENCE_STATES.CODE_SAKURA);
  const startedRef = useRef(false);
  const sakuraFrameReadyRef = useRef(false);
  const sakuraFinishedRef = useRef(false);
  const sakuraHandoffStartedRef = useRef(false);
  const closingFinishedRef = useRef(false);
  const flowerReadyRef = useRef(false);
  const musicAttemptedRef = useRef(false);
  const mutedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const volumeFrameRef = useRef<number | null>(null);
  const letterRef = useRef<HTMLElement>(null);
  const sakuraFrameRef = useRef<HTMLIFrameElement>(null);
  const gardenFrameRef = useRef<HTMLIFrameElement>(null);
  const flowerFrameRef = useRef<HTMLIFrameElement>(null);

  const dispatch = useCallback((event: ExperienceEvent) => {
    const next = transitionExperience(stateRef.current, event);
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
  }, []);

  const rampMusic = useCallback((target: number, duration: number) => {
    const context = audioContextRef.current;
    const gain = musicGainRef.current;
    if (context && gain) {
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(
        target,
        now + Math.max(duration, 0) / 1000,
      );
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    if (volumeFrameRef.current !== null) {
      window.cancelAnimationFrame(volumeFrameRef.current);
    }
    const initialVolume = audio.volume;
    const startedAt = performance.now();
    const durationMs = Math.max(duration, 1);
    const step = (now: number) => {
      const amount = Math.min(1, (now - startedAt) / durationMs);
      audio.volume = initialVolume + (target - initialVolume) * amount;
      if (amount < 1) {
        volumeFrameRef.current = window.requestAnimationFrame(step);
      } else {
        volumeFrameRef.current = null;
      }
    };
    volumeFrameRef.current = window.requestAnimationFrame(step);
  }, []);

  const unlockMusic = useCallback(() => {
    if (!EXPERIENCE_AUDIO.src) return;
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (!audioContextRef.current) {
        const audioWindow = window as Window & {
          webkitAudioContext?: typeof AudioContext;
        };
        const Context = window.AudioContext ?? audioWindow.webkitAudioContext;
        if (Context) {
          const context = new Context();
          const source = context.createMediaElementSource(audio);
          const gain = context.createGain();
          gain.gain.value = 0;
          source.connect(gain);
          gain.connect(context.destination);
          audio.volume = 1;
          audioContextRef.current = context;
          musicGainRef.current = gain;
        } else {
          audio.volume = 0;
        }
      }
      void audioContextRef.current?.resume().catch(() => undefined);
    } catch {
      audio.volume = 0;
    }
  }, []);

  const beginExperience = useCallback(() => {
    if (startedRef.current) return;
    if (
      EXPERIENCE_CONFIG.fullscreen.enabled &&
      document.fullscreenEnabled &&
      !document.fullscreenElement
    ) {
      try {
        const request = document.documentElement.requestFullscreen?.();
        void request?.catch(() => undefined);
      } catch {
        // Fullscreen is optional; the story still starts from the same gesture.
      }
    }
    startedRef.current = true;
    setStarted(true);
    unlockMusic();
    if (sakuraFrameReadyRef.current) {
      sakuraFrameRef.current?.contentWindow?.postMessage(
        { type: "story:start" },
        window.location.origin,
      );
    }
    if (sakuraFinishedRef.current) {
      dispatch({ type: "SAKURA_COMPLETE" });
    }
  }, [dispatch, unlockMusic]);

  const openLetter = useCallback(() => {
    if (stateRef.current !== EXPERIENCE_STATES.RABBIT_DISCOVERY) return;
    gardenFrameRef.current?.contentWindow?.postMessage(
      { type: "story:interact-rabbit" },
      window.location.origin,
    );
    dispatch({ type: "RABBIT_INTERACT" });
  }, [dispatch]);

  const finishFlowerTransition = useCallback(() => {
    if (
      !closingFinishedRef.current ||
      !flowerReadyRef.current ||
      stateRef.current !== EXPERIENCE_STATES.LETTER_CLOSING
    ) {
      return;
    }
    setGardenLeaving(true);
    dispatch({ type: "FLOWER_TRANSITION_READY" });
  }, [dispatch]);

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const type = messageType(event.data);

      if (event.source === sakuraFrameRef.current?.contentWindow) {
        if (type === "story:sakura-ready") {
          sakuraFrameReadyRef.current = true;
          if (startedRef.current) {
            sakuraFrameRef.current?.contentWindow?.postMessage(
              { type: "story:start" },
              window.location.origin,
            );
          }
        } else if (type === "story:sakura-complete") {
          sakuraFinishedRef.current = true;
          if (startedRef.current) dispatch({ type: "SAKURA_COMPLETE" });
        }
        return;
      }

      if (event.source === gardenFrameRef.current?.contentWindow) {
        if (type === "story:garden-ready") {
          setGardenReady(true);
          if (
            GARDEN_STATES.has(stateRef.current) &&
            !sakuraHandoffStartedRef.current
          ) {
            sakuraHandoffStartedRef.current = true;
            setSakuraLeaving(true);
          }
        } else if (type === "story:rabbit-ready") {
          dispatch({ type: "RABBIT_NEAR" });
        } else if (type === "story:rabbit-not-ready") {
          dispatch({ type: "RABBIT_AWAY" });
        } else if (type === "story:rabbit-interact") {
          openLetter();
        } else if (type === "story:fullscreen-exit" && document.fullscreenElement) {
          void document.exitFullscreen().catch(() => undefined);
        }
        return;
      }

      if (event.source === flowerFrameRef.current?.contentWindow) {
        if (type === "story:flower-ready") {
          flowerReadyRef.current = true;
          finishFlowerTransition();
        } else if (type === "story:flower-complete") {
          dispatch({ type: "FLOWER_COMPLETE" });
        }
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [dispatch, finishFlowerTransition, openLetter]);

  useEffect(() => {
    const syncFullscreen = () => {
      setFullscreenSupported(
        Boolean(
          document.fullscreenEnabled &&
            typeof document.documentElement.requestFullscreen === "function",
        ),
      );
      setFullscreenActive(Boolean(document.fullscreenElement));
    };

    syncFullscreen();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    window.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      window.removeEventListener("keydown", onEscape);
    };
  }, []);

  useEffect(() => {
    const shouldPlay = started && gardenReady && GARDEN_STATES.has(state);
    if (!shouldPlay || !EXPERIENCE_AUDIO.src || musicAttemptedRef.current) return;

    const audio = audioRef.current;
    if (!audio) return;
    musicAttemptedRef.current = true;
    audio.loop = EXPERIENCE_AUDIO.loop;
    audio.volume = audioContextRef.current ? 1 : 0;
    void audio
      .play()
      .then(() => {
        rampMusic(
          mutedRef.current ? 0 : EXPERIENCE_AUDIO.volume,
          EXPERIENCE_AUDIO.fadeInDuration,
        );
      })
      .catch(() => setAudioUnavailable(true));
  }, [gardenReady, rampMusic, started, state]);

  useEffect(() => {
    if (isLetterState(state)) letterRef.current?.focus();
  }, [state]);

  useEffect(() => {
    if (state !== EXPERIENCE_STATES.COMPLETED) {
      setFinaleReady(false);
      return;
    }

    const timeout = window.setTimeout(
      () => setFinaleReady(true),
      EXPERIENCE_CONFIG.final.settleDelayMs,
    );
    return () => window.clearTimeout(timeout);
  }, [state]);

  useEffect(() => {
    if (!sakuraLeaving) return;
    const timeout = window.setTimeout(
      () => setSakuraLeaving(false),
      sceneRetireDelay(),
    );
    return () => window.clearTimeout(timeout);
  }, [sakuraLeaving]);

  useEffect(() => {
    if (!gardenLeaving) return;
    const timeout = window.setTimeout(
      () => setGardenLeaving(false),
      sceneRetireDelay(),
    );
    return () => window.clearTimeout(timeout);
  }, [gardenLeaving]);

  useEffect(
    () => () => {
      if (volumeFrameRef.current !== null) {
        window.cancelAnimationFrame(volumeFrameRef.current);
      }
      audioRef.current?.pause();
      void audioContextRef.current?.close();
    },
    [],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === "e" &&
        !event.repeat &&
        stateRef.current === EXPERIENCE_STATES.RABBIT_DISCOVERY
      ) {
        event.preventDefault();
        openLetter();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openLetter]);

  const toggleMusic = () => {
    if (!EXPERIENCE_AUDIO.src || audioUnavailable) return;
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    if (musicAttemptedRef.current) {
      rampMusic(
        nextMuted ? 0 : EXPERIENCE_AUDIO.volume,
        nextMuted
          ? EXPERIENCE_AUDIO.fadeOutDuration
          : EXPERIENCE_AUDIO.fadeInDuration,
      );
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenEnabled) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      } else {
        const request = document.documentElement.requestFullscreen?.();
        void request?.catch(() => undefined);
      }
    } catch {
      setFullscreenActive(Boolean(document.fullscreenElement));
    }
  };

  const onSakuraFadeEnd = (event: ReactTransitionEvent<HTMLDivElement>) => {
    if (event.propertyName === "opacity" && sakuraLeaving) {
      setSakuraLeaving(false);
    }
  };

  const onGardenFadeEnd = (event: ReactTransitionEvent<HTMLDivElement>) => {
    if (event.propertyName === "opacity" && gardenLeaving) {
      setGardenLeaving(false);
    }
  };

  const onLetterUnfolded = (event: ReactAnimationEvent<HTMLElement>) => {
    if (
      event.target === event.currentTarget &&
      event.animationName === "story-letter-unfold"
    ) {
      dispatch({ type: "LETTER_OPENED" });
    }
  };

  const onLetterClosed = (event: ReactAnimationEvent<HTMLElement>) => {
    if (
      event.target === event.currentTarget &&
      event.animationName === "story-letter-close"
    ) {
      closingFinishedRef.current = true;
      finishFlowerTransition();
    }
  };

  const onLetterTextComplete = (
    event: ReactAnimationEvent<HTMLParagraphElement>,
  ) => {
    if (event.animationName === "story-letter-line") setLetterTextReady(true);
  };

  const continueFromLetter = () => {
    closingFinishedRef.current = false;
    flowerReadyRef.current = false;
    setLetterTextReady(false);
    dispatch({ type: "LETTER_CONTINUE" });
  };

  const activeChapterId = chapterForState(state);
  const activeChapter = chapters.find((chapter) => chapter.id === activeChapterId);
  const sakuraChapter = chapters.find((chapter) => chapter.id === "code-sakura");
  const gardenChapter = chapters.find((chapter) => chapter.id === "her-garden");
  const flowerChapter = chapters.find(
    (chapter) => chapter.id === "love-words-flower",
  );

  if (!activeChapter || !sakuraChapter || !gardenChapter || !flowerChapter) {
    return null;
  }

  const showGarden = GARDEN_STATES.has(state) || gardenLeaving;
  const showFlower =
    state === EXPERIENCE_STATES.LETTER_CLOSING ||
    state === EXPERIENCE_STATES.LOVE_WORDS_FLOWER ||
    state === EXPERIENCE_STATES.COMPLETED;
  const isGardenActive = GARDEN_STATES.has(state) && !gardenLeaving;
  const isFlowerActive =
    state === EXPERIENCE_STATES.LOVE_WORDS_FLOWER ||
    state === EXPERIENCE_STATES.COMPLETED;
  const letterVisible = isLetterState(state);
  const activeStep =
    activeChapterId === "code-sakura"
      ? 1
      : activeChapterId === "her-garden"
        ? 2
        : 3;
  const letterStyle = {
    "--letter-title-size": LETTER_CONFIG.typography.titleSize,
    "--letter-body-size": LETTER_CONFIG.typography.bodySize,
    "--letter-signature-size": LETTER_CONFIG.typography.signatureSize,
  } as CSSProperties;
  const finalStyle = {
    "--final-max-width": `${FINAL_MESSAGE_CONFIG.maxWidth}px`,
    "--final-reveal-duration": `${FINAL_MESSAGE_CONFIG.revealDuration}ms`,
    "--final-message-delay": `${Math.round(FINAL_MESSAGE_CONFIG.revealDuration * 0.42)}ms`,
    "--final-alignment": FINAL_MESSAGE_CONFIG.alignment,
  } as CSSProperties;

  return (
    <main
      className="story-experience"
      data-testid="experience-app"
      data-state={state}
    >
      <div className="story-scene-layers" aria-hidden={letterVisible}>
        {(state === EXPERIENCE_STATES.CODE_SAKURA || sakuraLeaving) && (
          <div
            key="sakura-layer"
            className={`story-scene-layer story-sakura-layer ${sakuraLeaving ? "is-leaving" : "is-visible"}`}
            onTransitionEnd={onSakuraFadeEnd}
            aria-hidden={state !== EXPERIENCE_STATES.CODE_SAKURA}
          >
            <iframe
              ref={sakuraFrameRef}
              title={sakuraChapter.title}
              aria-label={sakuraChapter.title}
              data-testid="scene-frame"
              src={sakuraChapter.scene}
              allow="fullscreen; autoplay"
              loading="eager"
              tabIndex={state === EXPERIENCE_STATES.CODE_SAKURA ? 0 : -1}
              onLoad={() => {
                sakuraFrameReadyRef.current = true;
                if (startedRef.current) {
                  sakuraFrameRef.current?.contentWindow?.postMessage(
                    { type: "story:start" },
                    window.location.origin,
                  );
                }
              }}
            />
          </div>
        )}

        {showGarden && (
          <div
            key="garden-layer"
            className={`story-scene-layer story-garden-layer ${gardenLeaving ? "is-leaving" : gardenReady ? "is-visible" : "is-preloading"}`}
            onTransitionEnd={onGardenFadeEnd}
            aria-hidden={!isGardenActive}
          >
            <iframe
              ref={gardenFrameRef}
              title={gardenChapter.title}
              aria-label={gardenChapter.title}
              data-testid="scene-frame"
              src={gardenChapter.scene}
              allow="fullscreen; autoplay"
              loading="eager"
              tabIndex={isGardenActive ? 0 : -1}
            />
          </div>
        )}

        {showFlower && (
          <div
            key="flower-layer"
            className={`story-scene-layer story-flower-layer ${isFlowerActive ? "is-visible" : "is-preloading"}`}
            aria-hidden={!isFlowerActive}
          >
            <iframe
              ref={flowerFrameRef}
              title={flowerChapter.title}
              aria-label={flowerChapter.title}
              data-testid="scene-frame"
              src={flowerChapter.scene}
              allow="fullscreen; autoplay"
              loading="eager"
              tabIndex={isFlowerActive ? 0 : -1}
            />
          </div>
        )}
      </div>

      <header className="story-chrome">
        <div className="story-wordmark" aria-label="Petals in the Universe">
          <span aria-hidden="true">✳</span>
          <span>
            Petals <i>in the Universe</i>
          </span>
        </div>
        <div className="story-chapter-label" aria-live="polite">
          <span>{activeChapter.eyebrow}</span>
          <strong>{activeChapter.title}</strong>
        </div>
        <div className="story-header-actions">
          <button
            className="story-audio-toggle"
            type="button"
            onClick={toggleMusic}
            disabled={!EXPERIENCE_AUDIO.src || audioUnavailable}
            aria-label={
              audioUnavailable
                ? "The soundtrack is unavailable"
                : !EXPERIENCE_AUDIO.src
                  ? "The soundtrack file has not been added yet"
                  : muted
                    ? "Unmute background music"
                    : "Mute background music"
            }
            aria-pressed={muted}
            title={
              !EXPERIENCE_AUDIO.src
                ? "Add the soundtrack to enable music"
                : audioUnavailable
                  ? "The soundtrack could not be played"
                  : muted
                    ? "Turn music on"
                    : "Mute music"
            }
          >
            {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            <span>{audioUnavailable || !EXPERIENCE_AUDIO.src ? "Music" : muted ? "Sound off" : "Sound on"}</span>
          </button>
          {fullscreenSupported && (
            <button
              className="story-fullscreen-toggle"
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreenActive ? "Exit fullscreen" : "Enter fullscreen"}
              title={fullscreenActive ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {fullscreenActive ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
            </button>
          )}
        </div>
        <div
          className="story-progress"
          role="progressbar"
          aria-label="Story progress"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={activeStep}
        >
          <span style={{ width: `${(activeStep / 3) * 100}%` }} />
        </div>
      </header>

      <section
        className={`story-start-curtain ${started ? "is-dismissed" : ""}`}
        aria-labelledby="story-start-title"
        aria-hidden={started}
      >
        <div className="story-start-copy">
          <span className="story-kicker">A QUIET STORY IN THREE WORLDS</span>
          <h1 id="story-start-title">
            A path of petals,
            <br />
            <em>made for you.</em>
          </h1>
          <p>
            Watch the sakura open. Follow its petals into the garden, where a
            little discovery is waiting.
          </p>
          <button
            className="story-start-button"
            type="button"
            onClick={beginExperience}
            disabled={started}
          >
            Enter the Experience <span aria-hidden="true">↗</span>
          </button>
          <span className="story-start-note">Your first gesture begins the story and requests fullscreen.</span>
        </div>
      </section>

      {state === EXPERIENCE_STATES.CODE_SAKURA && started && (
        <p className="story-whisper">The tree is opening the way.</p>
      )}
      {state === EXPERIENCE_STATES.HER_GARDEN && gardenReady && (
        <p className="story-whisper">Wander through the garden. Someone is waiting.</p>
      )}
      {state === EXPERIENCE_STATES.RABBIT_DISCOVERY && (
        <div className="story-rabbit-invitation" role="group" aria-label="Rabbit invitation">
          <span className="story-invitation-spark" aria-hidden="true">✧</span>
          <p>Something special is waiting for you...</p>
          <button type="button" onClick={openLetter}>
            Press E or tap the rabbit
          </button>
        </div>
      )}

      {letterVisible && (
        <div className={`story-letter-backdrop story-letter-backdrop--${state}`}>
          <section
            ref={letterRef}
            className={`story-letter-paper story-letter-paper--${state === EXPERIENCE_STATES.LETTER_OPENING ? "opening" : state === EXPERIENCE_STATES.LETTER_CLOSING ? "closing" : "reading"}`}
            style={letterStyle}
            role="dialog"
            aria-modal="true"
            aria-labelledby="letter-title"
            tabIndex={-1}
            onAnimationEnd={
              state === EXPERIENCE_STATES.LETTER_OPENING
                ? onLetterUnfolded
                : state === EXPERIENCE_STATES.LETTER_CLOSING
                  ? onLetterClosed
                  : undefined
            }
          >
            <div className="story-letter-fold" aria-hidden="true" />
            <div className="story-letter-content">
              <svg className="story-letter-ornament" viewBox="0 0 120 30" aria-hidden="true">
                <path d="M4 23 C25 6 36 6 58 16 C77 25 94 22 116 6" />
                <path d="M23 15 C17 7 11 8 8 11 C12 17 17 18 23 15Z" />
                <path d="M94 15 C101 8 107 9 111 12 C107 18 101 19 94 15Z" />
                <circle cx="59" cy="16" r="3" />
              </svg>
              <div className={`story-letter-copy ${state === EXPERIENCE_STATES.LETTER_READING ? "is-visible" : ""}`}>
                <h2
                  id="letter-title"
                  style={{
                    fontFamily: LETTER_CONFIG.typography.titleFamily,
                    fontSize: "var(--letter-title-size)",
                  }}
                >
                  {LETTER_CONFIG.title}
                </h2>
                {LETTER_CONFIG.showDate && LETTER_CONFIG.date && (
                  <p
                    className="story-letter-date"
                    style={{ fontFamily: LETTER_CONFIG.typography.bodyFamily }}
                  >
                    {LETTER_CONFIG.date}
                  </p>
                )}
                <p
                  className="story-letter-greeting"
                  style={{
                    fontFamily: LETTER_CONFIG.typography.bodyFamily,
                    fontSize: "var(--letter-body-size)",
                  }}
                >
                  {LETTER_CONFIG.greeting}
                </p>
                {LETTER_CONFIG.paragraphs.map((paragraph, index) => (
                  <p
                    className="story-letter-paragraph"
                    key={`${index}-${paragraph}`}
                    style={{
                      animationDelay: `${(index + 1) * LETTER_CONFIG.typography.revealStaggerMs}ms`,
                      fontFamily: LETTER_CONFIG.typography.bodyFamily,
                      fontSize: "var(--letter-body-size)",
                    }}
                  >
                    {paragraph}
                  </p>
                ))}
                <p
                  className="story-letter-closing"
                  style={{
                    fontFamily: LETTER_CONFIG.typography.bodyFamily,
                    animationDelay: `${(LETTER_CONFIG.paragraphs.length + 1) * LETTER_CONFIG.typography.revealStaggerMs}ms`,
                  }}
                >
                  {LETTER_CONFIG.closing}
                </p>
                <p
                  className="story-letter-signature"
                  onAnimationEnd={onLetterTextComplete}
                  style={{
                    fontFamily: LETTER_CONFIG.typography.signatureFamily,
                    fontSize: "var(--letter-signature-size)",
                    animationDelay: `${(LETTER_CONFIG.paragraphs.length + 2) * LETTER_CONFIG.typography.revealStaggerMs}ms`,
                  }}
                >
                  {LETTER_CONFIG.signature}
                </p>
                {state === EXPERIENCE_STATES.LETTER_READING && letterTextReady && (
                  <button
                    className="story-letter-next"
                    type="button"
                    onClick={continueFromLetter}
                  >
                    {LETTER_CONFIG.nextButtonText} <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            </div>
          </section>
          {state === EXPERIENCE_STATES.LETTER_CLOSING && (
            <div className="story-petal-trail" aria-hidden="true">
              {Array.from({ length: 18 }, (_, index) => (
                <span
                  key={index}
                  style={{
                    left: `${((index * 37) % 88) + 6}%`,
                    animationDelay: `${(index % 6) * 90}ms`,
                    animationDuration: `${900 + (index % 5) * 150}ms`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {state === EXPERIENCE_STATES.COMPLETED && finaleReady && (
        <section
          className="story-final-signature"
          style={finalStyle}
          aria-label="The final message"
          aria-live="polite"
          data-testid="final-presentation"
        >
          <h1 className="story-final-title">{FINAL_MESSAGE_CONFIG.title}</h1>
          {FINAL_MESSAGE_CONFIG.showMessage && (
            <p className="story-final-message">{FINAL_MESSAGE_CONFIG.message}</p>
          )}
        </section>
      )}

      <audio
        ref={audioRef}
        src={EXPERIENCE_AUDIO.src || undefined}
        loop={EXPERIENCE_AUDIO.loop}
        preload="none"
        hidden
        aria-hidden="true"
        onError={() => setAudioUnavailable(true)}
      />
    </main>
  );
}