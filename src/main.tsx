import React from "react";
import ReactDOM from "react-dom/client";
import { lang } from "./i18n";
import { Root } from "./Root";
import { startUrlSync } from "./urlSync";
import { loadModuleUI } from "./modules";
import { loadModuleContent } from "./modules/contents";
import { loadSlice } from "./modules/engine";
import { useStore } from "./store";
import "./index.css";

// Prerendered pages already say it; the dev server serves index.html for every path.
document.documentElement.lang = lang;

const container = document.getElementById("root")!;
const tree = (
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
// Prerendered pages arrive with their HTML, which React takes over in place (#140).
// The dev server sends an empty #root, so there it renders from scratch.
const start = () => {
  useStore.fixInitialState();
  startUrlSync();
  if (container.hasChildNodes()) ReactDOM.hydrateRoot(container, tree);
  else ReactDOM.createRoot(container).render(tree);
};
// A /learn page's module loads on demand (src/modules/engine.ts and src/modules/index.ts): its slice,
// which the store needs before anything reads it, and its interface, so the stage never waits on it.
// A sorting page has both already. If the interface fails to load, React starts anyway and the stage
// loads it again when it renders.
const module = useStore.getState().module;
// Its article too: the page hydrates with it (#70).
const slice = Promise.all([loadSlice(module).then(() => useStore.getState().addModule(module)), loadModuleContent(module)]);
// The interface may need more for the first frame (ModuleUI.preload: a sorting page opening on a wheel,
// say); that loads alongside too, and if it fails the stage makes do (sorting draws bars until it's there).
const ui = loadModuleUI(module)
  .then((ui) => ui.preload?.(useStore.getState()))
  .catch(() => undefined);
// Without its slice a /learn page can't start (leaving the page mid-download aborts it): the prerendered
// page stays as it is, readable, without the stage.
Promise.all([slice, ui]).then(start, () => {});
