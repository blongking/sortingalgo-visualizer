import { TargetIcon } from "@radix-ui/react-icons";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useElementSize } from "@/hooks/useElementSize";

const SEEN_KEY = "guess-seen";
// Remembered per browser: until someone has tried it, the toggle says it's new (the tour may be long done).
const seenBefore = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === "true";
  } catch {
    return true;
  }
};
import * as Popover from "@radix-ui/react-popover";
import { useShallow } from "zustand/react/shallow";
import { localized } from "@/i18n";
import { useModuleUI } from "@/modules";
import { engines } from "@/modules/engine";
import { loadQuestions } from "@/game";
import { selectGameQuestion, useStore } from "@/store";
import { cn } from "@/utils/cn";
import { Button } from "./ui/button";
import { popoverClass } from "./ui/popover";

const text = localized({
  en: {
    unavailable: (why: string) => `Guess mode unavailable: ${why}`,
    on: (right: number, asked: number) => `Guess mode on, ${right} right out of ${asked}: turn it off`,
    off: "Guess mode: it stops to ask what comes next",
    newLabel: (label: string) => `New: ${label}`,
    toggle: "Guess",
    new: "New",
  },
  es: {
    unavailable: (why) => `Modo adivinanza no disponible: ${why}`,
    on: (right, asked) =>
      `Modo adivinanza activado, ${right} ${right === 1 ? "acierto" : "aciertos"} de ${asked}: desactívalo`,
    off: "Modo adivinanza: se detiene para preguntar qué sigue",
    newLabel: (label) => `Nuevo: ${label}`,
    toggle: "Adivina",
    new: "Nuevo",
  },
});

// Guess mode loads when it's turned on, not with the page: its cards (GamePanel.tsx) and the
// modules' question builders (registered with @/game). The toggle fetches them once the page is idle,
// and waits for them if it's tapped first, so guess mode never runs without its questions.
const loadPanel = () => import("./GamePanel");
let gameLoaded = false;
const loadGame = () =>
  Promise.all([loadPanel(), loadQuestions()]).then(() => {
    gameLoaded = true;
  });

/** Starts loading guess mode once the browser has nothing better to do. Only a head start. */
const usePreloadGame = () => {
  useEffect(() => {
    const preload = () => loadGame().catch(() => {});
    if (typeof window.requestIdleCallback !== "function") {
      const timer = window.setTimeout(preload, 2000);
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(preload, { timeout: 4000 });
    return () => window.cancelIdleCallback(idle);
  }, []);
};

const PanelBody = lazy(() => loadPanel().then((m) => ({ default: m.PanelBody })));
const PhoneFeedback = lazy(() => loadPanel().then((m) => ({ default: m.PhoneFeedback })));
const DockQuestion = lazy(() => loadPanel().then((m) => ({ default: m.DockQuestion })));

/** Whether the module on stage has a guess mode, in the view on stage. */
const useHasGame = () => useStore((s) => s.view === "single" && engines[s.module].game !== undefined);

/** Why guess mode can't play the run on stage (too many items, say), or null when it can. */
const useGameUnavailable = () => useStore((s) => engines[s.module].gameUnavailable?.(s) ?? null);

/**
 * Turns guess mode on and off, and while it's on, keeps the score: "Guess 3/5"
 * where there's room, the target and "3/5" on phones.
 */
export const GameToggle = ({ compact }: { compact?: boolean }) => {
  const { isOn, toggle, score } = useStore(
    useShallow((s) => ({ isOn: s.isGameOn, toggle: s.toggleGame, score: s.gameScore })),
  );
  const unavailable = useGameUnavailable();
  const { gameFix } = useModuleUI();
  // Only the label: the fix itself is worked out on the tap, from the store as it is then.
  const fixLabel = useStore((s) => gameFix?.(s)?.label ?? null);
  const [seen, setSeen] = useState(seenBefore);
  usePreloadGame();
  if (!useHasGame()) return null;
  // Guess is on and can play this run; when it can't, the toggle looks off.
  const playing = isOn && unavailable === null;
  // "New" only where Guess can be tried: a toggle that only says why it's off would never clear it.
  const isNew = !seen && unavailable === null;
  const tally = `${score.right}/${score.asked}`;
  const markSeen = () => {
    if (seen) return;
    setSeen(true);
    try {
      localStorage.setItem(SEEN_KEY, "true");
    } catch {
      // Private mode: it just says "new" again next time.
    }
  };
  const onClick = () => {
    if (unavailable) return;
    markSeen();
    if (isOn || gameLoaded) return toggle();
    // Turned on before guess mode has loaded: on once it has (a second tap meanwhile changes nothing).
    loadGame().then(
      () => !useStore.getState().isGameOn && useStore.getState().toggleGame(),
      () => {},
    );
  };
  const label = unavailable
    ? text.unavailable(unavailable)
    : playing
      ? text.on(score.right, score.asked)
      : text.off;
  const button = (
    <Button
      variant={playing ? "primary" : "ghost"}
      size={compact && !playing ? "icon" : "sm"}
      onClick={onClick}
      aria-pressed={playing}
      aria-label={!compact && isNew ? `${text.toggle} ${text.new}: ${label}` : !compact && !label.startsWith(text.toggle) ? `${text.toggle}: ${label}` : isNew ? text.newLabel(label) : label}
      title={label}
      data-tour="game"
      className={cn(
        "relative h-10 shrink-0",
        (!compact || playing) && "gap-1.5 px-3.5",
        compact && playing && "px-3",
        !playing && !compact && "border border-line/70",
        unavailable && "cursor-not-allowed opacity-50 hover:bg-transparent",
      )}
    >
      <TargetIcon />
      {!compact && `${text.toggle} `}
      {playing && <span className="font-mono text-xs">{tally}</span>}
      {isNew &&
        (compact ? (
          <span
            aria-hidden
            className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-secondary ring-2 ring-background"
          />
        ) : (
          <span
            aria-hidden
            className="absolute -right-2 -top-2 rounded-full bg-secondary px-1.5 py-px text-[10px] font-bold uppercase leading-4 text-background"
          >
            {text.new}
          </span>
        ))}
    </Button>
  );
  if (!unavailable) return button;
  // Not disabled: touch screens never show the title, so the toggle opens a note saying why it's off.
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{button}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className={cn(popoverClass, "flex w-64 flex-col gap-3 text-sm")}>
          <p>{unavailable}.</p>
          {fixLabel && (
            <Button
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => {
                gameFix?.(useStore.getState())?.apply();
                markSeen();
              }}
            >
              {fixLabel}
            </Button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

/** Guess mode's panel under the stage: at least this tall, with this much space above it (CSS pixels). */
const GAME_PANEL_MIN_HEIGHT = 112;
const GAME_PANEL_GAP = 8;
/**
 * Room the panel takes from the stage while guess mode is on, on screens wider than a phone:
 * what a stage sizing itself for it subtracts. Phones take none (the question takes the dock's place).
 */
export const GAME_ROOM = GAME_PANEL_MIN_HEIGHT + GAME_PANEL_GAP;

/** Guess mode is on, in single view, and can play the run on stage. */
const useGuessOn = () => {
  const on = useStore((s) => s.isGameOn && s.view === "single");
  const unavailable = useGameUnavailable();
  return on && unavailable === null;
};

/**
 * Guess mode on the stage. Wider than a phone: under the stage, the question waiting for an
 * answer or how the last one went, in room the stage gives up once while guess mode is on.
 * Phones have no room to give: the question takes the dock's place (GameDock), and the
 * explanation floats just above the stage for a few seconds.
 */
export const GameLayer = () => {
  const phone = useStore((s) => s.isMobile);
  if (!useGuessOn()) return null;

  if (phone)
    return (
      // Just above the stage, over the step sentence and the pickers for those few seconds:
      // the stage stays in full view, with whatever the explanation talks about.
      <div className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 flex items-end justify-center">
        <Suspense fallback={null}>
          <PhoneFeedback />
        </Suspense>
      </div>
    );

  return (
    // Its size comes from GAME_PANEL_MIN_HEIGHT and GAME_PANEL_GAP, so GAME_ROOM always matches it,
    // even before its contents have loaded.
    <div
      className="flex shrink-0 flex-col justify-end"
      style={{ minHeight: GAME_PANEL_MIN_HEIGHT, marginTop: GAME_PANEL_GAP }}
    >
      <Suspense fallback={null}>
        <PanelBody />
      </Suspense>
    </div>
  );
};

/**
 * The playback dock, and on phones the question waiting for an answer in its place: at least
 * as tall as the dock was, so the stage keeps its size. Playback can't go on until it's
 * answered; then the dock is back. The dock stays mounted throughout: it drives playback.
 */
export const GameDock = ({ hidden, children }: { hidden?: boolean; children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { height } = useElementSize(ref);
  // The dock's height while it was last on screen (0 while hidden).
  const [dockHeight, setDockHeight] = useState(0);
  if (height > 0 && height !== dockHeight) setDockHeight(height);
  const waiting = useStore((s) => (s.isMobile ? selectGameQuestion(s) : null));
  const question = useGuessOn() ? waiting : null;
  return (
    <>
      <div ref={ref} className={cn("w-full", (hidden || question) && "hidden")}>
        {children}
      </div>
      {question && !hidden && (
        <Suspense fallback={<div className="mx-auto w-full max-w-5xl" style={{ minHeight: dockHeight || undefined }} />}>
          <DockQuestion question={question} minHeight={dockHeight || undefined} />
        </Suspense>
      )}
    </>
  );
};
