import { localized } from "@/i18n";
import type { ModuleManifest } from "@/routes";
import { structures } from "./algorithms";
import type { StructureAlgorithm } from "./types";

const text = localized({
  en: {
    title: "Data structures",
    summary: "A plain BST, a self-balancing AVL tree and a binary min-heap, one operation at a time.",
    count: (n: number) => `${n} structures`,
    moduleTitle: "Trees and Heaps, Step by Step: BST, AVL Tree, Binary Heap",
    moduleDescription:
      "Insert into and delete from a binary search tree, an AVL tree or a binary min-heap, and replay every comparison, rotation and swap against its line of pseudocode.",
    algorithmTitle: (title: string) => `${title} Visualized: Insert, Search, Delete`,
    section: "Data structures",
    about: "About these data structures",
    structure: (named: string) => `the ${named}`,
  },
  es: {
    title: "Estructuras de datos",
    summary: "Un BST simple, un árbol AVL autobalanceado y un montículo mínimo binario, operación por operación.",
    count: (n) => `${n} estructuras`,
    moduleTitle: "Árboles y montículos paso a paso: BST, árbol AVL, montículo binario",
    moduleDescription:
      "Inserta y borra en un árbol binario de búsqueda, un árbol AVL o un montículo mínimo binario, y repite cada comparación, rotación e intercambio junto a su línea de pseudocódigo.",
    algorithmTitle: (title) => `${title} paso a paso: insertar, buscar, borrar`,
    section: "Estructuras de datos",
    about: "Sobre estas estructuras de datos",
    structure: (named) => named,
  },
});

/** Data structures' pages, what search engines and hints say on them, and its landing card. */
export const structuresManifest = {
  pages: {
    base: "/learn",
    slugs: {
      bst: "binary-search-tree",
      avl: "avl-tree",
      heap: "binary-heap",
    },
    start: false,
    race: false,
  },
  translated: true,
  landing: { title: text.title, summary: text.summary, count: text.count(Object.keys(structures).length) },
  seo: {
    section: text.section,
    start: { title: text.moduleTitle, description: text.moduleDescription },
    algorithm: (algorithm: StructureAlgorithm) => {
      const { title, shortDescription } = structures[algorithm];
      return { title: text.algorithmTitle(title), description: shortDescription.slice(0, 200), crumb: title };
    },
  },
  hints: {
    start: text.about,
    works: (algorithm: StructureAlgorithm) => text.structure(structures[algorithm].named),
  },
  example: { algorithm: "avl", search: "?ops=i10.i20&values=medium&order=ascending&speed=2x" },
} as const satisfies ModuleManifest<StructureAlgorithm>;
