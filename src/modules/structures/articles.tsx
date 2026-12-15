import { Explanation, Section } from "@/components/Article";
import { articleText } from "@/components/articleText";
import { PageLink } from "@/components/PageLink";
import { localized } from "@/i18n";
import type { Nav } from "@/modules/types";
import { structures } from "./algorithms";
import { structurePseudocode } from "./pseudocode";
import type { StructureAlgorithm } from "./types";

const structureText = localized({
  en: {
    howItWorks: (title: string) =>
      `How ${/^[AEIOU]/.test(title) ? "an" : "a"} ${title.replace(/ \(.*\)$/, "").toLowerCase().replace("avl", "AVL")} works`,
    moduleTitle: "Data structures",
    moduleIntro:
      "Three structures that keep values ready to find: a plain search tree, a self-balancing AVL tree and a binary heap. Type a value, insert or delete it, and every comparison, rotation and swap plays back one step at a time.",
    groups: { Trees: "Trees", Heaps: "Heaps" },
    searchInsertDelete: "Search, insert, delete",
    searchSorted: {
      title: "Searching a sorted list instead",
      text: "A sorted array gives the same halving without any tree: look at the middle, drop the half that can't hold the value, repeat. It can't take inserts cheaply, which is what a search tree is for.",
      label: "Binary search, step by step",
      href: "/learn/binary-search/",
    },
    atAGlance: "At a glance",
    compare: "Compare",
    examPractice: "Exam practice",
    exam: {
      bst: "Exam questions often show a search tree and ask you to draw it after an insert. To practise, turn on Guess: before each new value lands, the tree stops and asks you to tap the spot where it will go, then shows the answer.",
      avl: "Exam questions often show an AVL tree and ask you to draw it after an insert, rotations and all. To practise, turn on Guess: before each new value lands, the tree stops and asks you to tap where it will go, then whether the tree will have to rotate, and shows the answer.",
      heap: "Exam questions often show a heap and ask you to draw it after an insert. To practise, turn on Guess: once a new value is placed at the bottom, the heap stops and asks how many swaps it will take to climb, then shows the answer.",
    } satisfies Record<StructureAlgorithm, string>,
  },
  es: {
    howItWorks: (named) => `Cómo funciona ${named}`,
    moduleTitle: "Estructuras de datos",
    moduleIntro:
      "Tres estructuras que mantienen los valores listos para encontrarlos: un árbol de búsqueda simple, un árbol AVL autobalanceado y un montículo binario. Escribe un valor, insértalo o bórralo, y cada comparación, rotación e intercambio se reproduce paso a paso.",
    groups: { Trees: "Árboles", Heaps: "Montículos" },
    searchInsertDelete: "Buscar, insertar, borrar",
    searchSorted: {
      title: "Buscar en una lista ordenada",
      text: "Un arreglo ordenado da la misma partición a la mitad sin ningún árbol: mira el medio, descarta la mitad que no puede tener el valor y repite. No admite inserciones baratas, y para eso sirve un árbol de búsqueda.",
      label: "Búsqueda binaria, paso a paso",
      href: "/es/learn/binary-search/",
    },
    atAGlance: "De un vistazo",
    compare: "Compara",
    examPractice: "Práctica para exámenes",
    exam: {
      bst: "En los exámenes suelen mostrar un árbol de búsqueda y pedir que lo dibujes después de una inserción. Para practicar, activa Adivina: antes de que cada valor nuevo llegue a su lugar, el árbol se detiene y te pide que toques el lugar donde quedará, y luego muestra la respuesta.",
      avl: "En los exámenes suelen mostrar un árbol AVL y pedir que lo dibujes después de una inserción, con sus rotaciones. Para practicar, activa Adivina: antes de que cada valor nuevo llegue a su lugar, el árbol se detiene y te pide que toques dónde quedará, luego pregunta si el árbol tendrá que rotar, y muestra la respuesta.",
      heap: "En los exámenes suelen mostrar un montículo y pedir que lo dibujes después de una inserción. Para practicar, activa Adivina: cuando un valor nuevo queda al fondo, el montículo se detiene y pregunta cuántos intercambios hará para subir, y luego muestra la respuesta.",
    },
  },
});

const structureOrder = Object.keys(structures) as StructureAlgorithm[];

const StructureIndex = ({ current, onNavigate }: { current?: StructureAlgorithm; onNavigate?: Nav["onNavigate"] }) => (
  <ul className="tap-rows flex flex-wrap gap-x-6 gap-y-2">
    {structureOrder.map((algorithm) => (
      <li key={algorithm}>
        {algorithm === current ? (
          <span className="font-semibold">{structures[algorithm].title}</span>
        ) : (
          <PageLink to={{ module: "structures", page: "algorithm", algorithm }} onNavigate={onNavigate}>
            {structures[algorithm].title}
          </PageLink>
        )}
      </li>
    ))}
  </ul>
);

export const StructuresArticle = ({ onNavigate }: { onNavigate?: Nav["onNavigate"] }) => (
  <>
    <header className="flex flex-col gap-3">
      <h1 className="text-display font-semibold">{structureText.moduleTitle}</h1>
      <p className="text-lg text-foreground/80">{structureText.moduleIntro}</p>
    </header>
    {(["Trees", "Heaps"] as const).map((group) => (
      <Section key={group} title={structureText.groups[group]}>
        <ul className="tap-rows flex flex-col divide-y divide-edge">
          {structureOrder
            .filter((algorithm) => structures[algorithm].group === group)
            .map((algorithm) => (
              <li key={algorithm} className="flex flex-col gap-1 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <PageLink to={{ module: "structures", page: "algorithm", algorithm }} onNavigate={onNavigate}>
                    {structures[algorithm].title}
                  </PageLink>
                  <span className="font-mono text-xs text-foreground/60">{structures[algorithm].cost}</span>
                </div>
                <p className="text-sm text-foreground/75">{structures[algorithm].shortDescription}</p>
              </li>
            ))}
        </ul>
      </Section>
    ))}
  </>
);

export const StructureArticle = ({ algorithm, onNavigate }: { algorithm: StructureAlgorithm; onNavigate?: Nav["onNavigate"] }) => {
  const { title, named, shortDescription, longDescription, cost, shape, shapeLabel } = structures[algorithm];
  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-display font-semibold">{title}</h1>
        <p className="text-lg text-foreground/80">{shortDescription}</p>
      </header>
      <Explanation title={structureText.howItWorks(named)}>
        <p className="leading-relaxed text-foreground/80">{longDescription}</p>
      </Explanation>
      <Section title={structureText.atAGlance}>
        <table className="w-full max-w-lg text-sm">
          <tbody>
            {(
              [
                [structureText.searchInsertDelete, cost],
                [shapeLabel, shape],
              ] as const
            ).map(([name, value]) => (
              <tr key={name} className="border-b border-edge last:border-0">
                <th scope="row" className="py-2.5 pr-6 text-left align-top font-normal text-foreground/70">
                  {name}
                </th>
                <td className="py-2.5">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Explanation title={articleText.pseudocode}>
        <pre className="overflow-x-auto rounded-2xl border border-edge bg-surface p-5 font-mono text-[13px] leading-6">
          {structurePseudocode[algorithm].join("\n")}
        </pre>
      </Explanation>
      <Section title={structureText.examPractice}>
        <p className="leading-relaxed text-foreground/80">{structureText.exam[algorithm]}</p>
      </Section>
      {algorithm === "bst" && (
        <Section title={structureText.searchSorted.title}>
          <p className="leading-relaxed text-foreground/80">{structureText.searchSorted.text}</p>
          <p>
            <a href={structureText.searchSorted.href} className="font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground">
              {structureText.searchSorted.label}
            </a>
          </p>
        </Section>
      )}
      <Section title={structureText.compare}>
        <StructureIndex current={algorithm} onNavigate={onNavigate} />
      </Section>
    </>
  );
};


