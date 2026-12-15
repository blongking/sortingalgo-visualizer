// Guess mode's question and answer cards: loaded when guess mode is turned on (Game.tsx), not with the page.
import { CheckCircledIcon, CrossCircledIcon, ResetIcon, TargetIcon } from "@radix-ui/react-icons";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import { localized } from "@/i18n";
import { FEEDBACK_MS, isCellQuestion, type Question } from "@/game";
import { selectGameQuestion, useStore, type StoreState } from "@/store";
import { cn } from "@/utils/cn";

const text = localized({
  en: {
    dialog: "Your guess",
    status: "How it went",
    streak: (n: number) => ` ${n} in a row.`,
    reset: (right: number, asked: number) => `Score ${right} out of ${asked}: start over`,
    resetTitle: "Start the score over",
    spots: "Spots",
    yes: "Yes",
    no: "No",
    /** The keys that answer yes and no, lowercase. */
    yesKey: "y",
    noKey: "n",
    idle: "Guess is on: playback stops before key moments to ask what comes next.",
  },
  es: {
    dialog: "Tu respuesta",
    status: "Cómo te fue",
    streak: (n) => ` ${n} seguidas.`,
    reset: (right, asked) => `Puntaje: ${right} de ${asked}. Empezar de nuevo`,
    resetTitle: "Reiniciar el puntaje",
    spots: "Lugares",
    yes: "Sí",
    no: "No",
    yesKey: "s",
    noKey: "n",
    idle: "Modo adivinanza: se detiene antes de cada momento clave para preguntarte qué sigue.",
  },
});

const optionClass =
  "tap-target relative h-10 min-w-12 rounded-full border border-line/70 px-4 font-mono text-sm font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary";

type Feedback = NonNullable<StoreState["gameFeedback"]>;

/** The card guess mode asks and answers in. */
const Card = ({
  question,
  right,
  className,
  style,
  children,
}: {
  question: boolean;
  right?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) => (
  <div
    role={question ? "dialog" : undefined}
    aria-label={question ? text.dialog : undefined}
    style={style}
    className={cn(
      "flex min-h-14 w-full flex-col justify-center gap-2 rounded-2xl border bg-surface px-4 py-2.5 shadow-lg",
      right ? "border-primary" : "border-edge",
      className,
    )}
  >
    {children}
  </div>
);

/** How the last answer went, with the score's reset beside it. */
const FeedbackLine = ({ feedback }: { feedback: Feedback }) => {
  const { score, reset } = useStore(useShallow((s) => ({ score: s.gameScore, reset: s.resetGame })));
  return (
    <p role="status" aria-label={text.status} className="flex items-start gap-2 text-sm text-foreground">
      {feedback.right ? (
        <CheckCircledIcon className="mt-0.5 shrink-0 text-primary" />
      ) : (
        <CrossCircledIcon className="mt-0.5 shrink-0 text-tertiary" />
      )}
      <span className="flex-1">
        {feedback.text}
        {feedback.right && score.streak > 1 && (
          <span className="font-semibold text-primary">{text.streak(score.streak)}</span>
        )}
      </span>
      <button
        type="button"
        onClick={reset}
        className="tap-target relative shrink-0 rounded-full p-1 text-foreground/60 hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={text.reset(score.right, score.asked)}
        title={text.resetTitle}
      >
        <ResetIcon />
      </button>
    </p>
  );
};

/** A question's prompt and the ways to answer it. */
const QuestionBody = ({ question }: { question: Question }) => {
  const answer = useStore((s) => s.answerGame);
  return (
    <>
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <TargetIcon className="shrink-0 text-secondary" />
        {question.prompt}
      </p>
      {question.kind === "choice" && (
        <div className="flex flex-wrap gap-2">
          {question.options.map((option, k) => {
            const label = question.optionLabels?.[k] ?? String(option);
            return (
              <button
                key={option}
                type="button"
                // Numbers stay monospaced so they line up; words ("Dead end", "4 stays") read in the body font.
                className={cn(optionClass, !/^\d+$/.test(label) && "font-sans")}
                onClick={() => answer(option)}
                aria-keyshortcuts={/^[A-Z]$/.test(label) ? `${k + 1} ${label}` : String(k + 1)}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
      {question.kind === "slot" && (
        // The spots as buttons too: for keyboards, screen readers and fingers on small trees.
        <div
          role="group"
          aria-label={text.spots}
          className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] pointer-coarse:-my-1.5 pointer-coarse:py-1.5"
        >
          {question.slots.map((slot) => (
            <button
              key={slot.key}
              type="button"
              className="tap-target relative h-8 shrink-0 whitespace-nowrap rounded-full border border-line/70 px-3 text-xs text-foreground/85 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => answer(slot.key)}
            >
              {slot.label}
            </button>
          ))}
        </div>
      )}
      {question.kind === "yesno" && (
        <div className="flex gap-2">
          <button type="button" className={optionClass} onClick={() => answer(true)} aria-keyshortcuts={text.yesKey.toUpperCase()}>
            {text.yes}
          </button>
          <button type="button" className={optionClass} onClick={() => answer(false)} aria-keyshortcuts={text.noKey.toUpperCase()}>
            {text.no}
          </button>
        </div>
      )}
    </>
  );
};

/** Keys: 1–4 pick an option, Y and N (S and N in Spanish) answer yes-or-no, letters pick lettered cells. */
const useAnswerKeys = (question: Question | null) => {
  const answer = useStore((s) => s.answerGame);
  useEffect(() => {
    if (!question || question.kind === "slot") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey) return;
      if (question.kind === "yesno") {
        if (event.key === text.yesKey) answer(true);
        if (event.key === text.noKey) answer(false);
        return;
      }
      const k = Number(event.key);
      if (k >= 1 && k <= question.options.length) answer(question.options[k - 1]);
      // Lettered options (pathfinding's A–D cells) answer to their letter too.
      const lettered = question.optionLabels?.findIndex((l) => /^[A-Z]$/.test(l) && l === event.key.toUpperCase()) ?? -1;
      if (lettered >= 0) answer(question.options[lettered]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, answer]);
};

/**
 * The last answer's explanation while it's up: a few seconds, then it gets out of the way.
 * Not over a question that letters grid cells (stepped to by hand; playback waits for it
 * to go): the explanation's letters would point at the new cells.
 */
const useShownFeedback = (question: Question | null): Feedback | null => {
  const feedback = useStore((s) => s.gameFeedback);
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (!feedback) return;
    const show = window.setTimeout(() => setShown(feedback.id), 0);
    const hide = window.setTimeout(() => setShown(null), FEEDBACK_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [feedback]);
  return feedback !== null && shown === feedback.id && !isCellQuestion(question) ? feedback : null;
};

/** Phones: the last answer's explanation, floating just above the stage for a few seconds. */
export const PhoneFeedback = () => {
  const question = useStore(selectGameQuestion);
  const feedback = useShownFeedback(question);
  useAnswerKeys(question);
  if (!feedback) return null;
  return (
    <Card question={false} right={feedback.right} className="pointer-events-auto">
      <FeedbackLine feedback={feedback} />
    </Card>
  );
};

/** Wider than a phone: the question waiting for an answer or how the last one went, under the stage. */
export const PanelBody = () => {
  const question = useStore(selectGameQuestion);
  const feedback = useShownFeedback(question);
  useAnswerKeys(question);
  return question || feedback ? (
    <Card question={question !== null} right={!question && feedback?.right}>
      {feedback && <FeedbackLine feedback={feedback} />}
      {question && <QuestionBody question={question} />}
    </Card>
  ) : (
    <p className="flex items-center gap-2 px-1 pb-2 text-sm text-foreground/60">
      <TargetIcon className="shrink-0" />
      {text.idle}
    </p>
  );
};

/** Phones: the question in the playback dock's place, at least as tall as the dock was. */
export const DockQuestion = ({ question, minHeight }: { question: Question; minHeight?: number }) => (
  <Card question className="mx-auto max-w-5xl rounded-3xl p-4" style={{ minHeight }}>
    <QuestionBody question={question} />
  </Card>
);
