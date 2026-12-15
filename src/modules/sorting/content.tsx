import type { ModuleContent } from "@/modules/types";
import { AlgorithmArticle, RaceArticle, SortingArticle } from "./articles";
import { SortingThumb } from "./Thumbnail";
import { StageSnapshot } from "./stageSnapshot";

/** What the prerendered pages show of sorting: its articles, its landing thumbnail and its stage's first frame. */
export const sortingContent: ModuleContent<"sorting"> = {
  articles: { start: SortingArticle, algorithm: AlgorithmArticle, race: RaceArticle },
  Thumbnail: () => <SortingThumb className="h-16 w-full" />,
  StageSnapshot,
};
