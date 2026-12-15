import type { Question } from "./questions";

export { MAX_QUESTIONS } from "./spread";
export { isCellQuestion, type Answer, type CellQuestion, type Question, type Slot } from "./questions";

/**
 * What a question builder answers while its code is still loading (see registerQuestions):
 * no questions yet, and questionsOf doesn't keep it.
 */
export const NOT_LOADED: Question[] = Object.freeze([]) as unknown as Question[];

// Per run, worked out once: a run's frames never change, so neither do its questions.
const questionCache = new WeakMap<object, Question[]>();
export const questionsOf = <R extends object>(run: R, build: (run: R) => Question[]) => {
  let questions = questionCache.get(run);
  if (questions) return questions;
  questions = build(run);
  if (questions !== NOT_LOADED) questionCache.set(run, questions);
  return questions;
};

// Question builders that load with guess mode, not with the page (src/modules/sorting/questions.ts).
const questionLoaders: (() => Promise<unknown>)[] = [];
let questionsLoaded: Promise<unknown> | null = null;

/** Adds a module's question builders to what loads when guess mode does. */
export const registerQuestions = (load: () => Promise<unknown>) => {
  questionLoaders.push(load);
  questionsLoaded = null;
};

/** Loads every registered module's question builders (once; again after a failure). */
export const loadQuestions = () => {
  questionsLoaded ??= Promise.all(questionLoaders.map((load) => load())).catch((error: unknown) => {
    questionsLoaded = null;
    throw error;
  });
  return questionsLoaded;
};

// Which questions of a run have been answered, so replaying or stepping back and forth doesn't ask again.
const answered = new WeakMap<object, Set<number>>();
export const isAnswered = (q: Question) => answered.get(q.run)?.has(q.at) ?? false;
export const markAnswered = (q: Question) => {
  const set = answered.get(q.run) ?? new Set<number>();
  set.add(q.at);
  answered.set(q.run, set);
};
export const forgetAnswers = (run: object) => answered.delete(run);

/** How long an answer's explanation stays under the stage, in milliseconds. */
export const FEEDBACK_MS = 4500;

export type GameScore = { asked: number; right: number; streak: number; best: number };
export const NEW_SCORE: GameScore = { asked: 0, right: 0, streak: 0, best: 0 };
