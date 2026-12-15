// Unit tests open stores on any page, as the app does once a page's module has loaded. In the app,
// src/store.ts and navigate() load the /learn modules' slices on demand; here they're all loaded first.
// So are guess mode's question builders, which the app loads when guess mode is turned on.
import { loadSlice } from "@/modules/engine";
import { loadModuleContent } from "@/modules/contents";
import { loadQuestions } from "@/game";
import { MODULES } from "@/routes";

await Promise.all(MODULES.map(loadSlice));
await Promise.all(MODULES.map(loadModuleContent));
await loadQuestions();
