import { localized } from "@/i18n";
import type { ModuleManifest } from "@/routes";
import { ALGORITHM_COUNT, sortingAlgorithms } from "./algorithms";
import type { Algorithm } from "./types";

const text = localized({
  en: {
    title: "Sorting",
    summary: "From quadratic Bubble and Selection to O(n log n) Merge, Heap and Quick, plus non-comparing Radix.",
    count: (n: number) => (n === 1 ? "1 algorithm" : `${n} algorithms`),
    moduleTitle: (n: number) => `Sorting Algorithms Visualized: ${n} Sorts, Step by Step, with Sound`,
    moduleDescription:
      "Step through Quick, Merge, Heap, Insertion, Bubble, Radix and more on bars you can pause, rewind and hear. Each comparison and swap is tied to its pseudocode line, with time complexity beside it.",
    raceTitle: "Sorting Algorithm Race: Which Sort Does the Least Work?",
    raceDescription:
      "Give two to four sorts one shared array and a clock that ticks per comparison, swap or write. Switch to sorted, reversed or nearly sorted input to find each one's weak spot.",
    // Each title leads with what the page is (a visualizer) and the one thing people search it for.
    algorithmTitle: (algorithm: Algorithm, title: string) =>
      ({
        selection: `${title} Visualizer & Time Complexity`,
        insertion: `${title} Visualizer & Time Complexity`,
        bubble: `${title} Visualizer: Time Complexity & Pseudocode`,
        cocktail: `${title} Visualizer & Time Complexity`,
        shell: `${title} Visualizer: Gap Sequences & Time Complexity`,
        quick: `${title} Visualizer: Pivot, Partition & Time Complexity`,
        merge: `${title} Visualizer: Time Complexity & Recurrence`,
        heap: `${title} Visualizer & Time Complexity`,
        radix: `${title} Visualizer: Digit Passes & Time Complexity`,
      })[algorithm],
    algorithmDescription: (title: string, average: string) =>
      `${title} explained on live bars: pause or rewind any comparison, read the line of pseudocode it comes from, and check its complexity (${average} on average) against the rest.`,
    section: "Sorting",
    about: "About sorting algorithms",
  },
  es: {
    title: "Ordenamiento",
    summary: "Desde los cuadráticos Bubble y Selection hasta Merge, Heap y Quick en O(n log n), más Radix, que no compara.",
    count: (n) => (n === 1 ? "1 algoritmo" : `${n} algoritmos`),
    moduleTitle: (n) => `Algoritmos de ordenamiento visualizados: ${n} métodos, un paso a la vez`,
    moduleDescription:
      "Recorre Quick, Merge, Heap, Insertion, Bubble, Radix y más sobre barras que puedes pausar, rebobinar y escuchar. Cada comparación e intercambio se une a su pseudocódigo, con la complejidad al lado.",
    raceTitle: "Carrera de ordenamientos: quién hace menos trabajo con el mismo arreglo",
    raceDescription:
      "Dale a dos, tres o cuatro ordenamientos un mismo arreglo y un reloj que avanza por comparación, intercambio o escritura. Prueba entradas ordenadas, invertidas o casi ordenadas.",
    // The Spanish name first, then the English one: English searches belong on the English page.
    algorithmTitle: (algorithm, title) =>
      `${
        {
          selection: "Ordenamiento por selección",
          insertion: "Ordenamiento por inserción",
          bubble: "Ordenamiento de burbuja",
          cocktail: "Ordenamiento coctelera",
          shell: "Ordenamiento Shell",
          quick: "Ordenamiento rápido",
          merge: "Ordenamiento por mezcla",
          heap: "Ordenamiento por montículo",
          radix: "Ordenamiento por base",
        }[algorithm]
      }: ${title} paso a paso, visualizado`,
    algorithmDescription: (title, average) =>
      `${title} explicado sobre barras en vivo: pausa o rebobina cualquier comparación, lee la línea de pseudocódigo de la que sale y compara su complejidad (${average} en promedio).`,
    section: "Ordenamiento",
    about: "Sobre los algoritmos de ordenamiento",
  },
});

/** Sorting's pages, what search engines and hints say on them, and its landing card. */
export const sortingManifest = {
  pages: {
    base: "",
    slugs: {
      selection: "selection-sort",
      insertion: "insertion-sort",
      bubble: "bubble-sort",
      cocktail: "cocktail-shaker-sort",
      shell: "shell-sort",
      quick: "quick-sort",
      merge: "merge-sort",
      heap: "heap-sort",
      radix: "radix-sort",
    },
    race: true,
  },
  translated: true,
  landing: { title: text.title, summary: text.summary, count: text.count(Object.keys(sortingAlgorithms).length) },
  seo: {
    section: text.section,
    start: { title: text.moduleTitle(ALGORITHM_COUNT), description: text.moduleDescription },
    race: { title: text.raceTitle, description: text.raceDescription },
    algorithm: (algorithm: Algorithm) => {
      const { title, timeComplexity } = sortingAlgorithms[algorithm];
      return {
        title: text.algorithmTitle(algorithm, title),
        description: text.algorithmDescription(title, timeComplexity.average),
        crumb: title,
      };
    },
  },
  hints: {
    start: text.about,
    works: (algorithm: Algorithm) => sortingAlgorithms[algorithm].title,
  },
  example: { algorithm: "heap", search: "?size=40&input=reversed&mode=bars&speed=2x&seed=9ix&race=insertion%2Cquick%2Cmerge" },
} as const satisfies ModuleManifest<Algorithm>;
