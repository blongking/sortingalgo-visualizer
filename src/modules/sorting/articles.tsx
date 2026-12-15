import { Explanation, type Link, Section } from "@/components/Article";
import { articleText } from "@/components/articleText";
import { PageLink } from "@/components/PageLink";
import { localized } from "@/i18n";
import type { Nav } from "@/modules/types";
import { algorithmGroups } from "./algorithmGroups";
import { ALGORITHM_COUNT, capitalized, inWords, raceDescription, sortingAlgorithms } from "./algorithms";
import { pseudocode } from "./generators";
import type { Algorithm } from "./types";

const text = localized({
  en: {
    bestCase: "Best case",
    averageCase: "Average case",
    worstCase: "Worst case",
    extraMemory: "Extra memory",
    stable: "Stable",
    stableYes: "Yes: equal values keep their order",
    stableNo: "No: equal values may swap places",
    complexity: "Time and space complexity",
    workItOut: (link: Link) => (
      <>
        {link("How to work out big-O by counting the steps")}.
      </>
    ),
    pseudocodeNote: "Run it above and the line being executed lights up, while the caption spells out what that step just did.",
    handTrace: (link: Link) => (
      <>
        Stuck on why the inner loop stops at n − 1 − i? {link("Trace bubble sort by hand on four numbers")}.
      </>
    ),
    compare: "Compare with other algorithms",
    orRace: (title: string, race: Link) => (
      <>
        Or put {title} in a {race("race")} against others on the same array.
      </>
    ),
    sortingTitle: "Sorting algorithms",
    sortingIntro: (n: string) =>
      `${n} sorting algorithms you can pause, rewind and step through. Every comparison and swap is drawn on the bars, the pseudocode line behind it lights up, and a caption says what happened. Any run, with its exact array, can be sent as a link.`,
    allSorting: "All sorting algorithms",
    average: (o: string) => `${o} average`,
    shuffleTitle: "Where the random arrays come from",
    shuffleHow:
      "A large random array here is the numbers 1 to n in shuffled order, and the shuffle is Fisher–Yates: start at the last position, swap it with a random position at or before it, then step one place left and repeat. Each of the n! possible orders comes from exactly one sequence of choices, so every order is equally likely.",
    shuffleNaive:
      "A shortcut many tutorials show, swapping each position with a random one anywhere in the array, looks just as random but isn't: some orders come up more often than others.",
    shuffleWhy: (race: Link) => (
      <>
        A lopsided shuffle quietly skews anything that relies on random input, such as a fair {race("race")} between sorts on the same array.
      </>
    ),
    shuffleAi: (study: Link) => <>Chatbots asked to shuffle do worse still: {study("we tested 11 AI models")}, and none shuffled fairly.</>,
    deepDiveTitle: "Time complexity in depth",
    deepDives: {
      quick: {
        title: "Why quick sort's worst case is O(n²)",
        paragraphs: [
          "Each partition scans the part it is sorting once, so the total cost is the number of levels of recursion times n. When the pivots land near the middle there are about log₂ n levels, which gives O(n log n). By default the pivot is the last value, so on input that is already sorted or reversed it is always the largest or smallest value left: one side of the split is empty, the other holds everything else, and the recursion goes n levels deep. That adds up to (n − 1) + (n − 2) + … + 1 comparisons, about n²/2, which is O(n²).",
          "Choose the Sorted or Reversed input above and watch each partition peel off a single value, then change the Pivot setting to Median of three and watch the same array split in the middle. Real libraries avoid this with median-of-three or random pivots, and introsort, which many standard libraries use, switches to Heap Sort when the recursion gets too deep, which keeps the worst case at O(n log n).",
          "In its favour: it sorts in place, reads memory in order, and is often the fastest of the O(n log n) sorts on random data. Against it: the O(n²) worst case, and it is not stable.",
        ],
      },
      merge: {
        title: "Merge sort time complexity and its recurrence",
        paragraphs: [
          "Merge Sort sorts each half, then merges them. Merging n values takes at most n − 1 comparisons, so the cost follows the recurrence T(n) = 2·T(n/2) + O(n). Halving n gives log₂ n levels, and every level does O(n) work in total, so T(n) = O(n log n). The Master Theorem agrees (case 2: a = 2, b = 2, and f(n) = n matches n^(log₂ 2)).",
          "The extra memory is the buffer each merge writes into: n slots, so the space is O(n). In its favour: O(n log n) on every input, and it is stable. Against it: that buffer, which in-place sorts such as Quick and Heap Sort don't need.",
        ],
      },
      bubble: {
        title: "Bubble sort time complexity: best, average and worst case",
        paragraphs: [
          "Best case, O(n): with the early-exit flag, a sorted array takes one pass of n − 1 comparisons and no swaps, and the run ends. Switch Passes to Every pass in the settings to turn the flag off and see the same array cost n(n − 1)/2 comparisons. Worst case, O(n²): a reversed array makes every comparison a swap, and pass i compares n − 1 − i pairs, so the total is (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 comparisons.",
          "Random input needs only about half as many swaps, n(n − 1)/4, but the comparisons still add up to roughly n²/2, so the average case is O(n²) too. In its favour: it is simple, stable, needs no extra memory and notices sorted input. Against it: it is quadratic, and a small value near the end moves left only one slot per pass.",
        ],
      },
      shell: {
        title: "Shell sort gap sequences",
        paragraphs: [
          "The gap sequence decides how fast Shell Sort runs. By default this page halves the gap each round (n/2, n/4 … 1), the sequence Shell proposed. Its worst case is O(n²): with power-of-two gaps, values in even and odd positions never meet until the last round, so the early rounds can leave the hardest work for the end.",
          "Knuth's sequence (1, 4, 13, 40 …, each term three times the one before, plus one) has an O(n^1.5) worst case. Ciura's hand-tuned gaps (1, 4, 10, 23, 57, 132, 301, 701) are the best known in practice, though no tight bound has been proved for them. Pick Knuth or Ciura under Gaps in the settings to run the same array with them. Whichever sequence is used, the last round is a plain Insertion Sort on an array that is already nearly sorted, which is the case where Insertion Sort is fast.",
        ],
      },
      radix: {
        title: "Radix sort time complexity: O(d·(n + b))",
        paragraphs: [
          "Each pass is a stable counting pass over one digit and costs O(n + b), where b is the base (10 here). A number with d digits needs d passes, so the total is O(d·(n + b)). When d and b are fixed, as for 32-bit integers, that is linear in n, which beats O(n log n) because no two values are ever compared. The price is O(n + b) of extra memory for the buckets and the output.",
          "This page sorts least significant digit first (LSD), which only works because every pass is stable. MSD radix sort starts at the leading digit and sorts each bucket on its own, which can stop early and suits strings of different lengths. To sort negative numbers, radix-sort the absolute values of the negatives, reverse that result, and place it before the non-negatives.",
        ],
      },
    } as Partial<Record<Algorithm, { title: string; paragraphs: string[] }>>,
    searchSorted: (link: Link) => (
      <>
        Once a list is sorted, {link("binary search")} finds any value in about log₂ n probes: 30 for a billion values.
      </>
    ),
    goFurtherTitle: "Go further",
    goFurtherIntro: "Concept pages and data pages that go past the visualizers.",
    sortingNetworks: {
      label: "Sorting networks",
      href: "/learn/sorting-networks/",
      hint: "Sort with a fixed wiring diagram of compare-and-swap gates: 19 gates sort any 8 numbers.",
    },
    binarySearch: {
      label: "Binary search, step by step",
      href: "/learn/binary-search/",
      hint: "Halve a sorted list one probe at a time, with code in four languages.",
    },
    dataPages: [
      { label: "How to work out big-O by counting", href: "/data/big-o-by-counting/", hint: "Count the steps, then double the list." },
      { label: "How much work does each sorting algorithm do?", href: "/data/how-much-work/", hint: "Every comparison, swap and write, counted." },
      { label: "The sorting algorithm field guide", href: "/data/sorting-field-guide/", hint: "Nine sorts on one printable page." },
      { label: "Sorting algorithms in GCSE and A-level", href: "/data/gcse-sorting-algorithms/", hint: "Which exam boards name which sort." },
      { label: "Bubble sort by hand", href: "/data/bubble-sort-by-hand/", hint: "A pencil-and-paper trace on four numbers." },
      { label: "Joke sorts, run for real", href: "/data/joke-sorts/", hint: "Stalin sort, bogosort, sleep sort and slowsort." },
    ],
    conceptPages: "Data structures and graphs",
    structureLinks: { bst: "Binary search tree", avl: "AVL tree", heap: "Binary heap" },
    graphLinks: { kruskal: "Kruskal's algorithm", topo: "Topological sort" },
    raceTitle: "Sorting algorithm race",
    raceIntro: "Pick two, three or four sorts, give them one shared array, and watch the work pile up lane by lane.",
    raceTip:
      "Switch the input to nearly sorted and Insertion Sort overtakes Quick Sort, whose last-value pivot is at its weakest there. Reversed input shows the quadratic sorts at their worst, while Merge and Heap barely notice.",
  },
  es: {
    bestCase: "Mejor caso",
    averageCase: "Caso promedio",
    worstCase: "Peor caso",
    extraMemory: "Memoria extra",
    stable: "Estable",
    stableYes: "Sí: los valores iguales mantienen su orden",
    stableNo: "No: los valores iguales pueden cambiar de lugar",
    complexity: "Complejidad en tiempo y espacio",
    handTrace: (link) => (
      <>
        ¿No ves por qué el bucle interior se detiene en n − 1 − i? {link("Sigue el ordenamiento de burbuja a mano con cuatro números")} (en inglés).
      </>
    ),
    workItOut: (link) => (
      <>
        {link("Cómo calcular la O grande contando los pasos")} (en inglés).
      </>
    ),
    pseudocodeNote:
      "Ejecútalo arriba: la línea en curso se ilumina y el subtítulo cuenta qué acaba de hacer ese paso.",
    compare: "Compara con otros algoritmos",
    orRace: (title, race) => (
      <>
        O pon a {title} en una {race("carrera")} contra otros con el mismo arreglo.
      </>
    ),
    sortingTitle: "Algoritmos de ordenamiento",
    sortingIntro: (n) =>
      `${n} algoritmos de ordenamiento que puedes pausar, rebobinar y recorrer paso a paso. Cada comparación e intercambio se dibuja en las barras, se ilumina la línea de pseudocódigo correspondiente y un subtítulo cuenta lo que pasó. Cualquier ejecución, con su arreglo exacto, se puede enviar como enlace.`,
    allSorting: "Todos los algoritmos de ordenamiento",
    average: (o) => `${o} en promedio`,
    shuffleTitle: "De dónde salen los arreglos aleatorios",
    shuffleHow:
      "Un arreglo aleatorio grande es aquí los números del 1 al n en orden mezclado, y la mezcla es Fisher–Yates: empieza en la última posición, la intercambia con una posición aleatoria igual o anterior, avanza un lugar a la izquierda y repite. Cada uno de los n! órdenes posibles sale de exactamente una secuencia de elecciones, así que todos los órdenes son igual de probables.",
    shuffleNaive:
      "Un atajo de muchos tutoriales, intercambiar cada posición con otra al azar de todo el arreglo, parece igual de aleatorio pero no lo es: algunos órdenes salen más que otros.",
    shuffleWhy: (race) => (
      <>
        Una mezcla desequilibrada sesga en silencio todo lo que depende de una entrada aleatoria, como una {race("carrera")} justa entre ordenamientos con el mismo arreglo.
      </>
    ),
    shuffleAi: (study) => (
      <>Los chatbots a los que se les pide mezclar lo hacen aún peor: {study("probamos 11 modelos de IA")} (en inglés) y ninguno mezcló de forma justa.</>
    ),
    deepDiveTitle: "La complejidad en detalle",
    deepDives: {
      quick: {
        title: "Por qué el peor caso de Quick Sort es O(n²)",
        paragraphs: [
          "Cada partición recorre una vez la parte que está ordenando, así que el costo total es el número de niveles de recursión por n. Cuando los pivotes caen cerca de la mitad hay unos log₂ n niveles y el resultado es O(n log n). Por defecto el pivote es el último valor, así que con una entrada ya ordenada o invertida siempre es el mayor o el menor que queda: un lado de la partición queda vacío, el otro tiene todo lo demás y la recursión llega a n niveles. Eso suma (n − 1) + (n − 2) + … + 1 comparaciones, unas n²/2, es decir O(n²).",
          "Elige arriba la entrada Ordenado o Invertido y mira cómo cada partición separa un solo valor; luego cambia el ajuste Pivote a Mediana de tres y mira cómo el mismo arreglo se parte por el medio. Las bibliotecas reales lo evitan con la mediana de tres o con pivotes aleatorios, e introsort, que usan muchas bibliotecas estándar, cambia a Heap Sort cuando la recursión se vuelve demasiado profunda, lo que mantiene el peor caso en O(n log n).",
          "A su favor: ordena en el lugar, lee la memoria en orden y suele ser el más rápido de los O(n log n) con datos aleatorios. En contra: el peor caso O(n²) y que no es estable.",
        ],
      },
      merge: {
        title: "Complejidad de Merge Sort y su recurrencia",
        paragraphs: [
          "Merge Sort ordena cada mitad y luego las mezcla. Mezclar n valores toma a lo sumo n − 1 comparaciones, así que el costo sigue la recurrencia T(n) = 2·T(n/2) + O(n). Dividir n a la mitad da log₂ n niveles y cada nivel hace O(n) trabajo en total, por lo que T(n) = O(n log n). El teorema maestro coincide (caso 2: a = 2, b = 2 y f(n) = n equivale a n^(log₂ 2)).",
          "La memoria extra es el búfer en el que escribe cada mezcla: n casillas, así que el espacio es O(n). A su favor: O(n log n) con cualquier entrada y es estable. En contra: ese búfer, que los ordenamientos en el lugar como Quick y Heap Sort no necesitan.",
        ],
      },
      bubble: {
        title: "Complejidad de Bubble Sort: mejor, promedio y peor caso",
        paragraphs: [
          "Mejor caso, O(n): con la bandera de salida temprana, un arreglo ordenado toma una pasada de n − 1 comparaciones sin intercambios, y la ejecución termina. Cambia Pasadas a Todas en los ajustes para quitar la bandera y ver cómo el mismo arreglo cuesta n(n − 1)/2 comparaciones. Peor caso, O(n²): un arreglo invertido convierte cada comparación en un intercambio, y la pasada i compara n − 1 − i pares, así que el total es (n − 1) + (n − 2) + … + 1 = n(n − 1)/2 comparaciones.",
          "Una entrada aleatoria necesita solo la mitad de los intercambios, n(n − 1)/4, pero las comparaciones siguen sumando cerca de n²/2, así que el caso promedio también es O(n²). A su favor: es simple, estable, no usa memoria extra y detecta una entrada ordenada. En contra: es cuadrático, y un valor pequeño cerca del final avanza hacia la izquierda solo una casilla por pasada.",
        ],
      },
      shell: {
        title: "Secuencias de saltos de Shell Sort",
        paragraphs: [
          "La secuencia de saltos decide qué tan rápido corre Shell Sort. Por defecto el salto se divide a la mitad en cada ronda (n/2, n/4 … 1), la secuencia que propuso Shell. Su peor caso es O(n²): con saltos que son potencias de dos, los valores de las posiciones pares e impares no se encuentran hasta la última ronda, así que las primeras rondas pueden dejar lo más difícil para el final.",
          "La secuencia de Knuth (1, 4, 13, 40 …, cada término es el triple del anterior más uno) tiene un peor caso de O(n^1,5). Los saltos de Ciura, ajustados a mano (1, 4, 10, 23, 57, 132, 301, 701), son los mejores que se conocen en la práctica, aunque no se ha demostrado una cota exacta para ellos. Elige Knuth o Ciura en Saltos, en los ajustes, para correr el mismo arreglo con ellas. Sea cual sea la secuencia, la última ronda es un Insertion Sort común sobre un arreglo casi ordenado, que es justo el caso en el que Insertion Sort es rápido.",
        ],
      },
      radix: {
        title: "Complejidad de Radix Sort: O(d·(n + b))",
        paragraphs: [
          "Cada pasada es un conteo estable sobre un dígito y cuesta O(n + b), donde b es la base (aquí 10). Un número de d dígitos necesita d pasadas, así que el total es O(d·(n + b)). Cuando d y b son fijos, como en los enteros de 32 bits, eso es lineal en n y mejora O(n log n), porque nunca se comparan dos valores. El precio es O(n + b) de memoria extra para las cubetas y la salida.",
          "Esta página ordena empezando por el dígito menos significativo (LSD), lo que solo funciona porque cada pasada es estable. Radix Sort MSD empieza por el dígito más significativo y ordena cada cubeta por separado, lo que puede terminar antes y sirve para cadenas de distinto largo. Para ordenar números negativos, ordena con Radix los valores absolutos de los negativos, invierte el resultado y colócalo antes de los no negativos.",
        ],
      },
    },
    searchSorted: (link) => (
      <>
        Una vez ordenada la lista, la {link("búsqueda binaria")} halla cualquier valor en unos log₂ n sondeos: 30 para mil millones de valores.
      </>
    ),
    goFurtherTitle: "Ir más lejos",
    goFurtherIntro: "Páginas de conceptos y de datos que van más allá de los visualizadores.",
    sortingNetworks: {
      label: "Redes de ordenamiento (sorting networks)",
      href: "/es/learn/sorting-networks/",
      hint: "Ordenan con un diagrama de cableado fijo de compuertas de comparar e intercambiar: 19 compuertas ordenan cualquier lista de 8 números.",
    },
    binarySearch: {
      label: "Búsqueda binaria, paso a paso",
      href: "/es/learn/binary-search/",
      hint: "Parte una lista ordenada a la mitad, un sondeo a la vez, con código en cuatro lenguajes.",
    },
    dataPages: [
      { label: "Cómo calcular la O grande contando los pasos (en inglés)", href: "/data/big-o-by-counting/", hint: "Cuenta los pasos y luego duplica la lista." },
      { label: "¿Cuánto trabajo hace cada ordenamiento? (en inglés)", href: "/data/how-much-work/", hint: "Cada comparación, intercambio y escritura, contados." },
      { label: "La guía de campo de los ordenamientos (en inglés)", href: "/data/sorting-field-guide/", hint: "Nueve ordenamientos en una página imprimible." },
      { label: "Ordenamientos en GCSE y A-level (en inglés)", href: "/data/gcse-sorting-algorithms/", hint: "Qué junta de exámenes nombra qué ordenamiento." },
      { label: "Bubble Sort a mano (en inglés)", href: "/data/bubble-sort-by-hand/", hint: "Un seguimiento con lápiz y papel con cuatro números." },
      { label: "Ordenamientos de broma, ejecutados de verdad (en inglés)", href: "/data/joke-sorts/", hint: "Stalin sort, bogosort, sleep sort y slowsort." },
    ],
    conceptPages: "Estructuras de datos y grafos",
    structureLinks: { bst: "Árbol binario de búsqueda", avl: "Árbol AVL", heap: "Montículo binario" },
    graphLinks: { kruskal: "Algoritmo de Kruskal", topo: "Orden topológico" },
    raceTitle: "Carrera de algoritmos de ordenamiento",
    raceIntro: "Elige dos, tres o cuatro ordenamientos, dales un mismo arreglo y mira cómo se acumula el trabajo carril por carril.",
    raceTip:
      "Cambia la entrada a casi ordenada e Insertion Sort adelanta a Quick Sort, cuyo pivote en el último valor está ahí en su punto más débil. Una entrada invertida muestra a los cuadráticos en su peor caso, mientras que Merge y Heap casi no lo notan.",
  },
});

const ComplexityTable = ({ algorithm }: { algorithm: Algorithm }) => {
  const { timeComplexity, space, stable } = sortingAlgorithms[algorithm];
  const rows: [string, string][] = [
    [text.bestCase, timeComplexity.best],
    [text.averageCase, timeComplexity.average],
    [text.worstCase, timeComplexity.worst],
    [text.extraMemory, space],
    [text.stable, stable ? text.stableYes : text.stableNo],
  ];
  return (
    <table className="w-full max-w-lg text-sm">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-b border-edge last:border-0">
            <th scope="row" className="py-2.5 pr-6 text-left font-normal text-foreground/70">
              {label}
            </th>
            <td className="py-2.5 font-mono">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

/** Every algorithm grouped by how it scales, linking to its page. */
const AlgorithmIndex = ({ current, onNavigate }: { current?: Algorithm; onNavigate?: Nav["onNavigate"] }) => (
  <div className="grid gap-6 sm:grid-cols-3">
    {algorithmGroups.map((group) => (
      <div key={group.label} className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
          {group.label} <span className="font-mono normal-case tracking-normal">{group.hint}</span>
        </h3>
        <ul className="tap-rows flex flex-col gap-1.5">
          {group.algorithms.map((algorithm) => (
            <li key={algorithm}>
              {algorithm === current ? (
                <span className="font-semibold">{sortingAlgorithms[algorithm].title}</span>
              ) : (
                <PageLink to={{ module: "sorting", page: "algorithm", algorithm }} onNavigate={onNavigate}>
                  {sortingAlgorithms[algorithm].title}
                </PageLink>
              )}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

export const AlgorithmArticle = ({ algorithm, onNavigate }: { algorithm: Algorithm; onNavigate?: Nav["onNavigate"] }) => {
  const { title, shortDescription, longDescription } = sortingAlgorithms[algorithm];
  const deepDive = text.deepDives[algorithm];
  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-display font-semibold">{title}</h1>
        <p className="text-lg text-foreground/80">{shortDescription}</p>
      </header>
      <Explanation title={articleText.howItWorks(title)}>
        <p className="leading-relaxed text-foreground/80">{longDescription}</p>
      </Explanation>
      <Section title={text.complexity}>
        <ComplexityTable algorithm={algorithm} />
        <p className="text-sm text-foreground/70">
          {text.workItOut((children) => (
            <a href="/data/big-o-by-counting/" className="font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground">
              {children}
            </a>
          ))}
        </p>
        {(algorithm === "quick" || algorithm === "merge" || algorithm === "heap") && (
          <p className="text-sm text-foreground/70">
            {text.searchSorted((children) => (
              <a href={text.binarySearch.href} className="font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground">
                {children}
              </a>
            ))}
          </p>
        )}
        {algorithm === "bubble" && (
          <p className="text-sm text-foreground/70">
            {text.handTrace((children) => (
              <a href="/data/bubble-sort-by-hand/" className="font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground">
                {children}
              </a>
            ))}
          </p>
        )}
      </Section>
      {deepDive && (
        <Explanation title={deepDive.title}>
          {deepDive.paragraphs.map((paragraph) => (
            <p key={paragraph} className="leading-relaxed text-foreground/80">
              {paragraph}
            </p>
          ))}
        </Explanation>
      )}
      <Explanation title={articleText.pseudocode}>
        <pre className="overflow-x-auto rounded-2xl border border-edge bg-surface p-5 font-mono text-[13px] leading-6">
          {pseudocode[algorithm].join("\n")}
        </pre>
        <p className="text-sm text-foreground/70">{text.pseudocodeNote}</p>
      </Explanation>
      <Section title={text.compare}>
        <AlgorithmIndex current={algorithm} onNavigate={onNavigate} />
        <p className="text-foreground/80">
          {text.orRace(title, (children) => (
            <PageLink to={{ module: "sorting", page: "race" }} onNavigate={onNavigate}>
              {children}
            </PageLink>
          ))}
        </p>
      </Section>
    </>
  );
};

export const SortingArticle = ({ onNavigate }: { onNavigate?: Nav["onNavigate"] }) => (
  <>
    <header className="flex flex-col gap-3">
      <h1 className="text-display font-semibold">{text.sortingTitle}</h1>
      <p className="text-lg text-foreground/80">{text.sortingIntro(capitalized(inWords(ALGORITHM_COUNT)))}</p>
    </header>
    <Section title={text.allSorting}>
      <ul className="tap-rows flex flex-col divide-y divide-edge">
        {(Object.keys(sortingAlgorithms) as Algorithm[]).map((algorithm) => {
          const { title, shortDescription, timeComplexity } = sortingAlgorithms[algorithm];
          return (
            <li key={algorithm} className="flex flex-col gap-1 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <PageLink to={{ module: "sorting", page: "algorithm", algorithm }} onNavigate={onNavigate}>
                  {title}
                </PageLink>
                <span className="font-mono text-xs text-foreground/60">{text.average(timeComplexity.average)}</span>
              </div>
              <p className="text-sm text-foreground/75">{shortDescription}</p>
            </li>
          );
        })}
      </ul>
    </Section>
    <Section title={text.goFurtherTitle}>
      <p className="leading-relaxed text-foreground/80">{text.goFurtherIntro}</p>
      <ul className="tap-rows flex flex-col divide-y divide-edge">
        {[text.sortingNetworks, text.binarySearch, ...text.dataPages].map(({ label, href, hint }) => (
          <li key={href} className="flex flex-col gap-1 py-4">
            <a href={href} className="font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground">
              {label}
            </a>
            <p className="text-sm text-foreground/75">{hint}</p>
          </li>
        ))}
      </ul>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/60">{text.conceptPages}</h3>
      <ul className="tap-rows flex flex-col gap-1.5">
        {(Object.keys(text.structureLinks) as (keyof typeof text.structureLinks)[]).map((algorithm) => (
          <li key={algorithm}>
            <PageLink to={{ module: "structures", page: "algorithm", algorithm }} onNavigate={onNavigate}>
              {text.structureLinks[algorithm]}
            </PageLink>
          </li>
        ))}
        {(Object.keys(text.graphLinks) as (keyof typeof text.graphLinks)[]).map((algorithm) => (
          <li key={algorithm}>
            <PageLink to={{ module: "graphs", page: "algorithm", algorithm }} onNavigate={onNavigate}>
              {text.graphLinks[algorithm]}
            </PageLink>
          </li>
        ))}
      </ul>
    </Section>
    <Section title={articleText.raceThem}>
      <p className="leading-relaxed text-foreground/80">
        {raceDescription}{" "}
        <PageLink to={{ module: "sorting", page: "race" }} onNavigate={onNavigate}>
          {articleText.startRace}
        </PageLink>
        .
      </p>
    </Section>
    <Section title={text.shuffleTitle}>
      <p className="leading-relaxed text-foreground/80">{text.shuffleHow}</p>
      <p className="leading-relaxed text-foreground/80">{text.shuffleNaive}</p>
      <p className="leading-relaxed text-foreground/80">
        {text.shuffleWhy((children) => (
          <PageLink to={{ module: "sorting", page: "race" }} onNavigate={onNavigate}>
            {children}
          </PageLink>
        ))}{" "}
        {text.shuffleAi((children) => (
          <a href="/data/ai-shuffle-test/" className="font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground">
            {children}
          </a>
        ))}
      </p>
    </Section>
  </>
);

export const RaceArticle = ({ onNavigate }: { onNavigate?: Nav["onNavigate"] }) => (
  <>
    <header className="flex flex-col gap-3">
      <h1 className="text-display font-semibold">{text.raceTitle}</h1>
      <p className="text-lg text-foreground/80">{text.raceIntro}</p>
    </header>
    <Explanation title={articleText.howRaceWorks}>
      <p className="leading-relaxed text-foreground/80">{raceDescription}</p>
      <p className="leading-relaxed text-foreground/80">{text.raceTip}</p>
    </Explanation>
    <Section title={articleText.learnEach}>
      <AlgorithmIndex onNavigate={onNavigate} />
    </Section>
  </>
);

