import { NOT_LOADED, registerQuestions, type Question } from "@/game";
import type { Algorithm } from "./types";
import type { Timeline } from "./timeline";

// Guess mode's questions load with guess mode (src/components/Game.tsx), not with the page: the
// builders are in sortQuestions.ts. Until they're here there are no questions, and nothing keeps
// that answer (questionsOf), so the run gets its questions once they arrive.
let build: ((run: Timeline, algorithm: Algorithm) => Question[]) | null = null;
registerQuestions(() =>
  import("./sortQuestions").then((m) => {
    build = m.sortQuestions;
  }),
);

/** Sorting: each algorithm asks about its key moment. */
export const sortQuestions = (run: Timeline, algorithm: Algorithm): Question[] => (build ? build(run, algorithm) : NOT_LOADED);
