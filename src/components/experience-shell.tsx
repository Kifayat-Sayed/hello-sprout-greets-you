import { useCallback, useEffect, useRef, useState } from "react";

type Chapter = {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  scene: string;
  tone: string;
  hint: string;
};

const chapters = [
  {
    id: "universe",
    title: "I Miss You Universe",
    eyebrow: "01 / COSMOS",
    description: "A universe of words gathers into orbit around a quiet sun.",
    scene: "/scenes/i-miss-you-universe/index.html",
    tone: "cosmos",
    hint: "Drag to look around · Scroll to zoom · Assemble the universe",
  },
  {
    id: "sakura",
    title: "Code Sakura",
    eyebrow: "02 / GROWTH",
    description: "A cherry blossom tree grows from a luminous skeleton of code.",
    scene: "/scenes/code-sakura/code-sakura.html",
    tone: "sakura",
    hint: "Drag to rotate · Scroll to zoom · R to replay · Space to pause",
  },
  {
    id: "garden",
    title: "Her Garden",
    eyebrow: "03 / ENCHANTED VALLEY",
    description: "A living valley of botanical cut-outs, wind, light and tiny visitors.",
    scene: "/scenes/her-garden/index.html?q=low&fx=0",
    tone: "garden",
    hint: "Explore the garden · Move through the living landscape",
  },
  {
    id: "seasons",
    title: "One Tree Four Seasons",
    eyebrow: "04 / THE TURNING YEAR",
    description: "One tree changes its colours as spring, summer, autumn and winter pass through it.",
    scene: "/scenes/one-tree-four-seasons/index.html",
    tone: "seasons",
    hint: "Drag to look around · Next season or Space · Grow again",
  },
  {
    id: "floating",
    title: "Floating Flower Garden",
    eyebrow: "05 / THE PORTRAIT IN BLOOM",
    description: "The garden releases its flowers and gathers them into the supplied photograph.",
    scene: "/scenes/floating-flower-garden/index.html",
    tone: "floating",
    hint: "The supplied photograph loads automatically · Choose a photo to replace it · Play again",
  },
  {
    id: "letter",
    title: "Love Letter Portrait",
    eyebrow: "06 / WORDS BECOME IMAGE",
    description: "A portrait is rebuilt from multilingual words, then colour returns beneath your touch.",
    scene: "/scenes/love-letter-portrait/index.html",
    tone: "letter",
    hint: "Move or touch over the portrait to reveal colour · Choose a photo · Save PNG",
  },
  {
    id: "words",
    title: "Love Words Flower",
    eyebrow: "07 / TYPOGRAPHIC BLOOM",
    description: "Thousands of multilingual sentences gather, grow and unfold into a flower.",
    scene: "/scenes/love-words-flower/index.html",
    tone: "words",
    hint: "Drag to orbit · Scroll to zoom · R to replay",
  },
  {
    id: "gypsophila",
    title: "Golden Gypsophila",
    eyebrow: "08 / GOLDEN LIGHT",
    description: "A delicate spray of baby’s breath grows above a reflective floor.",
    scene: "/scenes/gypsophila-golden/index.html",
    tone: "gypsophila",
    hint: "Grow it again to replay the bloom",
  },
  {
    id: "rose",
    title: "Particle Rose Bouquet",
    eyebrow: "09 / THE FINALE",
    description: "A dome of roses opens from tiny buds, built from hundreds of thousands of particles.",
    scene: "/scenes/particle-rose-bouquet/index.html",
    tone: "rose",
    hint: "R to restart · Space to pause · F fullscreen · E export video",
  },
] as const satisfies readonly Chapter[];

export function ExperienceShell() {
  const [entered, setEntered] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const transitionRef = useRef<number | null>(null);
  const current = chapters[active] ?? chapters[0];

  const goTo = useCallback(
    (next: number) => {
      const target = Math.max(0, Math.min(chapters.length - 1, next));
      if (target === active || loading) return;

      setLoading(true);
      if (transitionRef.current !== null) {
        window.clearTimeout(transitionRef.current);
      }
      transitionRef.current = window.setTimeout(() => {
        setActive(target);
        setMenuOpen(false);
        setLoading(false);
        transitionRef.current = null;
      }, 420);
    },
    [active, loading],
  );

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(
    () => () => {
      if (transitionRef.current !== null) {
        window.clearTimeout(transitionRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        if (entered) goTo(active + 1);
      }
      if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        if (entered) goTo(active - 1);
      }
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, entered, goTo]);

  const progress = ((active + 1) / chapters.length) * 100;

  return (
    <main
      className={`app tone-${current.tone} ${entered ? "is-entered" : "is-intro"}`}
      data-testid="experience-app"
      data-hydrated={hydrated ? "true" : "false"}
    >
      <div className="ambient-grain" aria-hidden="true" />
      {!entered ? (
        <section className="intro" aria-labelledby="intro-title">
          <div className="intro-orbit orbit-one" aria-hidden="true" />
          <div className="intro-orbit orbit-two" aria-hidden="true" />
          <div className="intro-copy" data-testid="intro-copy">
            <span className="kicker">A COLLECTION OF LIVING WORLDS</span>
            <h1 id="intro-title">
              Petals in
              <br />
              <em>the Universe</em>
            </h1>
            <p>
              Nine original creative experiences. One journey through light,
              nature, words and bloom.
            </p>
            <button
              className="enter-button"
              type="button"
              onClick={() => setEntered(true)}
            >
              Enter the experience <span aria-hidden="true">↗</span>
            </button>
          </div>
          <div className="intro-foot" aria-hidden="true">
            <span>AN INTERACTIVE DIGITAL GARDEN</span>
            <span>01 — 09 WORLDS</span>
          </div>
        </section>
      ) : (
        <>
          <div className={`scene-shell ${loading ? "fade-out" : "fade-in"}`}>
            <iframe
              key={current.id}
              title={current.title}
              aria-label={current.title}
              data-testid="scene-frame"
              src={current.scene}
              allow="fullscreen; autoplay"
              loading="eager"
            />
          </div>
          <header className="topbar">
            <button
              className="wordmark"
              type="button"
              onClick={() => setEntered(false)}
              aria-label="Return to introduction"
            >
              <span className="mark" aria-hidden="true">
                ✳
              </span>
              <span>
                Petals <i>in the Universe</i>
              </span>
            </button>
            <div className="top-meta" aria-label={`Chapter ${active + 1} of 9`}>
              <span>CHAPTER</span>
              <strong>
                {String(active + 1).padStart(2, "0")} <b>/</b> 09
              </strong>
            </div>
            <button
              className="chapters-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="chapter-menu"
              onClick={() => setMenuOpen((isOpen) => !isOpen)}
            >
              {menuOpen ? "CLOSE" : "CHAPTERS"}
              <span aria-hidden="true">{menuOpen ? "−" : "+"}</span>
            </button>
          </header>
          <section className="chapter-caption" aria-live="polite">
            <span className="chapter-eyebrow">{current.eyebrow}</span>
            <h2>{current.title}</h2>
            <p>{current.description}</p>
          </section>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Journey progress"
            aria-valuemin={1}
            aria-valuemax={chapters.length}
            aria-valuenow={active + 1}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className="chapter-controls">
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              disabled={active === 0}
              aria-label="Previous chapter"
            >
              <span aria-hidden="true">←</span>
            </button>
            <span aria-live="polite">
              {String(active + 1).padStart(2, "0")} <i>/</i> 09
            </span>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              disabled={active === chapters.length - 1}
              aria-label="Next chapter"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
          <div className="interaction-hint">{current.hint}</div>
          {menuOpen && (
            <nav
              className="chapter-menu"
              id="chapter-menu"
              aria-label="Choose a chapter"
            >
              <div className="menu-heading" aria-hidden="true">
                <span>THE JOURNEY</span>
                <span>09 CHAPTERS</span>
              </div>
              {chapters.map((chapter, index) => (
                <button
                  key={chapter.id}
                  type="button"
                  className={index === active ? "selected" : ""}
                  aria-current={index === active ? "step" : undefined}
                  onClick={() => goTo(index)}
                >
                  <span className="menu-number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="menu-title">{chapter.title}</span>
                  <span className="menu-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              ))}
            </nav>
          )}
          <div className="loading-veil" aria-hidden={!loading}>
            <span>TRANSITIONING</span>
          </div>
        </>
      )}
    </main>
  );
}
