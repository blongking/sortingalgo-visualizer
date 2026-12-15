import { localized } from "@/i18n";
import type { Algorithm } from "./types";

type AlgorithmText = {
  title: string;
  shortDescription: string;
  longDescription: string;
  /** What the yellow highlight means for this algorithm, if it uses it. */
  tempLabel?: string;
};

type AlgorithmData = {
  timeComplexity: {
    best: string;
    average: string;
    worst: string;
  };
  /** Extra memory beyond the array itself. */
  space: string;
  /** Keeps equal values in their original order. */
  stable: boolean;
  /** The algorithm moves values by writing them rather than swapping (merge, radix). */
  countsWrites?: boolean;
};

type AlgorithmDetails = AlgorithmText & AlgorithmData;

// Key order is the order shown in the UI; keep it in sync with `sortAlgorithms`.

const data: Record<Algorithm, AlgorithmData> = {
  selection: {
    space: "O(1)",
    stable: false,
    timeComplexity: { best: "O(n²)", average: "O(n²)", worst: "O(n²)" },
  },
  insertion: {
    space: "O(1)",
    stable: true,
    timeComplexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)" },
  },
  bubble: {
    space: "O(1)",
    stable: true,
    timeComplexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)" },
  },
  cocktail: {
    space: "O(1)",
    stable: true,
    timeComplexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)" },
  },
  shell: {
    space: "O(1)",
    stable: false,
    // No proven average-case result covers these halving gaps (n/2, n/4 … 1), or any practical gap sequence:
    // Sedgewick & Wayne list it as unknown (algs4.cs.princeton.edu/cheatsheet). Worst case Θ(n²) for these gaps.
    timeComplexity: { best: "O(n log n)", average: localized({ en: "unknown", es: "desconocida" }), worst: "O(n²)" },
  },
  quick: {
    // The recursion stack: about log n deep on average, n deep on sorted or reversed input with this
    // last-element pivot (no smaller-side-first recursion).
    space: "O(log n)–O(n)",
    stable: false,
    timeComplexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n²)" },
  },
  merge: {
    space: "O(n)",
    stable: true,
    timeComplexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)" },
    countsWrites: true,
  },
  heap: {
    space: "O(1)",
    stable: false,
    timeComplexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)" },
  },
  radix: {
    // d digits, base b = 10, as a real implementation does it: one counting pass per digit.
    space: "O(n + b)",
    stable: true,
    timeComplexity: { best: "O(d·(n+b))", average: "O(d·(n+b))", worst: "O(d·(n+b))" },
    countsWrites: true,
  },
};

const text = localized<Record<Algorithm, AlgorithmText>>({
  en: {
    selection: {
      title: "Selection Sort",
      shortDescription:
        "Scans the unsorted part for its minimum and drops it at the front. At most n − 1 swaps, but always about n²/2 comparisons, even on sorted input.",
      longDescription:
        "Each pass looks at every value still unsorted, remembers where the minimum is, and swaps it into the next slot of the sorted prefix. The prefix grows by one per pass, so after n − 1 passes the whole array is in order. The scan never stops early: a sorted array costs exactly as many comparisons as a shuffled one, so best, average and worst case are all O(n²). What it saves is writes, with never more than n − 1 swaps, which matters only when moving a value is far dearer than looking at it. The long-range swap can jump a value past an equal one, so it is not stable.",
    },
    insertion: {
      title: "Insertion Sort",
      shortDescription:
        "Grows a sorted prefix by sliding each new value left until it fits. Linear on sorted input, quadratic on reversed input.",
      longDescription:
        "Think of sorting a hand of cards: pick up the next one and slide it left past every larger card until it lands in place. The work per value equals the number of larger values sitting before it, so the total cost tracks how far the array is from sorted. An array already in order costs one comparison per value, O(n). A reversed array makes every value travel all the way to the front, about n²/2 shifts, O(n²), and random input lands at the same O(n²) on average. Because it only shifts past strictly larger values, equal values keep their order. That low overhead is why library sorts such as Timsort and introsort hand small slices to Insertion Sort.",
      tempLabel: "Sorted section",
    },
    bubble: {
      title: "Bubble Sort",
      shortDescription:
        "Compares neighbours and swaps any pair that is out of order, pass after pass. Stops early once a pass makes no swaps.",
      longDescription:
        "Every pass walks the array from left to right and swaps each adjacent pair that is the wrong way round, so the largest unsorted value is carried to the end like a bubble rising. With an early-exit flag, a pass with no swaps ends the run, so an already sorted array takes a single pass, O(n). But values only move one slot left per pass: a small value near the end (a “turtle”) needs a pass for every step it has to travel, which is why one misplaced minimum can cost n passes. Average and worst case are O(n²). It is stable and needs no extra memory, and it survives mainly as a teaching example.",
    },
    cocktail: {
      title: "Cocktail Shaker Sort",
      shortDescription:
        "Bubble Sort in both directions: a left-to-right pass pushes the maximum right, then a right-to-left pass pulls the minimum left.",
      longDescription:
        "Alternating the direction fixes Bubble Sort's turtle problem: a small value stuck near the end now reaches the front in one backward sweep instead of creeping one slot per pass. After each pair of sweeps both ends of the array are settled, so the unsorted window shrinks from both sides, and the run stops as soon as a sweep makes no swaps, giving O(n) on sorted input. The total number of swaps is the same as Bubble Sort's, one per out-of-order pair, so average and worst case stay O(n²). It is stable, sorts in place, and usually needs fewer passes than Bubble Sort, not fewer swaps.",
    },
    shell: {
      title: "Shell Sort",
      shortDescription:
        "Insertion Sort on values a gap apart, with the gap halved each round down to 1, so values cross long distances early.",
      longDescription:
        "Donald Shell's 1959 idea: plain Insertion Sort moves a value one slot at a time, so let it jump first. With gap g, every g-th value forms its own little list, and each list is insertion-sorted. The gap then shrinks (here n/2, n/4 … 1) until the final round is an ordinary Insertion Sort, by which point almost nothing is far from home. The speed depends heavily on the gap sequence. With these halving gaps the worst case is O(n²), though it is far quicker than that on typical input, and nobody has proved a formula for its average case; better sequences such as Ciura's do much better in practice. It sorts in place but is not stable, since a long jump can carry a value past an equal one.",
      tempLabel: "Same gap group",
    },
    quick: {
      title: "Quick Sort",
      shortDescription:
        "Picks a pivot, moves smaller values before it and larger ones after, then sorts each side the same way. O(n log n) on average, O(n²) at worst.",
      longDescription:
        "This version uses the Lomuto scheme with the last value as pivot. One left-to-right scan moves every value below the pivot into a growing block at the front, then the pivot is dropped just after that block, in its final position. The two sides are sorted the same way, recursively. When pivots split the array near the middle, the recursion is about log n levels deep and each level does O(n) work, giving O(n log n). This last-value pivot is a bad choice on input that is already sorted or reversed: every split leaves one side empty, the recursion goes n levels deep, and the run takes O(n²) comparisons. Real libraries avoid that with median-of-three or random pivots. It is not stable.",
      tempLabel: "Smaller than pivot",
    },
    merge: {
      title: "Merge Sort",
      shortDescription:
        "Splits the array in half until each piece holds one value, then merges sorted pieces back together. O(n log n) on every input.",
      longDescription:
        "Merging two sorted lists is easy: compare their front values, take the smaller, repeat, then copy whatever is left. Merge Sort builds on that by halving the array until every piece is a single value (trivially sorted) and merging pairs of pieces back up. There are about log₂ n levels of halving and each level merges n values in total, so it takes O(n log n) whether the input is sorted, reversed or random. Taking from the left piece on ties keeps equal values in order, which makes it stable, the reason it underpins sorts like Timsort. The cost is a buffer of n extra slots for merging.",
      tempLabel: "Merged",
    },
    heap: {
      title: "Heap Sort",
      shortDescription:
        "Heapifies the array so the maximum sits at index 0, swaps it behind the heap, sifts the new top down, and repeats. O(n log n), in place.",
      longDescription:
        "A max-heap is a binary tree packed into the array itself: the children of position i sit at 2i + 1 and 2i + 2, and every parent is at least as large as both. Building one from scratch takes O(n). From then on the maximum is always at index 0: swap it with the last value of the heap, shrink the heap by one, and sift the new top down until the parent rule holds again, which takes O(log n). Repeating that n times sorts the array in O(n log n) on every input, with no extra memory. The swaps leap across the array, so it is not stable, and its scattered memory access usually makes it slower than Quick Sort in practice.",
    },
    radix: {
      title: "Radix Sort",
      shortDescription:
        "Sorts integers one digit at a time, least significant digit first, without ever comparing two values with each other.",
      longDescription:
        "Each pass distributes the values into ten buckets by one decimal digit, ones first, then tens, then hundreds, and reads them back out in bucket order. The trick is that every pass is stable: values with the same current digit keep the order the earlier passes gave them, so after the pass on the most significant digit the whole array is sorted. With d digits and base b (here 10), it does d passes of O(n + b) work, O(d·(n + b)) in total, and it needs O(n + b) extra memory for the buckets. Since it never compares two values, the O(n log n) lower bound for comparison sorts doesn't apply, but it only works on keys that split into digits, such as integers or fixed-length strings.",
      tempLabel: "Placed this pass",
    },
  },
  es: {
    selection: {
      title: "Selection Sort",
      shortDescription:
        "Busca el mínimo de la parte sin ordenar y lo coloca adelante. Hace a lo sumo n − 1 intercambios, pero siempre unas n²/2 comparaciones, incluso si ya está ordenado.",
      longDescription:
        "En cada pasada revisa todos los valores que faltan, recuerda dónde está el mínimo y lo intercambia con la siguiente casilla del prefijo ordenado. El prefijo crece de a uno, así que tras n − 1 pasadas todo queda en orden. La búsqueda nunca termina antes: un arreglo ordenado cuesta las mismas comparaciones que uno mezclado, y por eso el mejor caso, el promedio y el peor son todos O(n²). Lo que ahorra son escrituras, nunca más de n − 1 intercambios, algo que importa solo cuando mover un valor cuesta mucho más que mirarlo. Ese intercambio a distancia puede saltar un valor por encima de otro igual, así que no es estable.",
    },
    insertion: {
      title: "Insertion Sort",
      shortDescription:
        "Hace crecer un prefijo ordenado deslizando cada valor nuevo hacia la izquierda hasta que encaja. Lineal si ya está ordenado, cuadrático si está invertido.",
      longDescription:
        "Piensa en ordenar las cartas de una mano: tomas la siguiente y la deslizas hacia la izquierda, más allá de cada carta mayor, hasta que cae en su lugar. El trabajo por valor es la cantidad de valores mayores que tiene delante, así que el costo total depende de qué tan lejos está el arreglo de estar ordenado. Un arreglo ya ordenado cuesta una comparación por valor, O(n). Uno invertido obliga a cada valor a viajar hasta el principio, unos n²/2 desplazamientos, O(n²), y una entrada aleatoria también queda en O(n²) en promedio. Como solo pasa por encima de valores estrictamente mayores, los iguales conservan su orden. Por ese bajo costo fijo, ordenamientos de biblioteca como Timsort e introsort le delegan los tramos pequeños.",
      tempLabel: "Parte ordenada",
    },
    bubble: {
      title: "Bubble Sort",
      shortDescription:
        "Compara vecinos e intercambia cada par desordenado, pasada tras pasada. Termina antes en cuanto una pasada no hace intercambios.",
      longDescription:
        "Cada pasada recorre el arreglo de izquierda a derecha e intercambia cada par vecino que está al revés, así que el mayor valor sin ordenar sube hasta el final como una burbuja. Con una bandera de salida temprana, una pasada sin intercambios termina la ejecución, y un arreglo ya ordenado toma una sola pasada, O(n). Pero los valores solo avanzan una casilla a la izquierda por pasada: un valor pequeño cerca del final (una “tortuga”) necesita una pasada por cada lugar que debe recorrer, y por eso un solo mínimo mal ubicado puede costar n pasadas. El caso promedio y el peor son O(n²). Es estable, no usa memoria extra y sobrevive sobre todo como ejemplo para enseñar.",
    },
    cocktail: {
      title: "Cocktail Shaker Sort",
      shortDescription:
        "Bubble Sort en los dos sentidos: una pasada de izquierda a derecha empuja el máximo a la derecha y otra de vuelta trae el mínimo a la izquierda.",
      longDescription:
        "Alternar el sentido resuelve el problema de las tortugas de Bubble Sort: un valor pequeño atascado cerca del final llega al principio en un solo barrido hacia atrás, en lugar de avanzar una casilla por pasada. Tras cada par de barridos los dos extremos quedan listos, así que la ventana sin ordenar se achica por ambos lados, y la ejecución termina en cuanto un barrido no hace intercambios, lo que da O(n) con una entrada ordenada. La cantidad total de intercambios es la misma que en Bubble Sort, uno por cada par desordenado, así que el caso promedio y el peor siguen en O(n²). Es estable, ordena en el lugar y suele necesitar menos pasadas que Bubble Sort, no menos intercambios.",
    },
    shell: {
      title: "Shell Sort",
      shortDescription:
        "Insertion Sort sobre valores separados por un salto que se divide a la mitad en cada ronda hasta llegar a 1, para que los valores recorran distancias largas temprano.",
      longDescription:
        "La idea de Donald Shell en 1959: Insertion Sort mueve un valor de a una casilla, así que mejor dejarlo saltar primero. Con un salto g, cada g-ésimo valor forma su propia lista pequeña, y cada lista se ordena por inserción. Después el salto se achica (aquí n/2, n/4 … 1) hasta que la última ronda es un Insertion Sort común, y para entonces casi nada está lejos de su lugar. La velocidad depende mucho de la secuencia de saltos. Con estos saltos que se dividen a la mitad, el peor caso es O(n²), aunque con entradas típicas es mucho más rápido y nadie ha demostrado una fórmula para su caso promedio; secuencias mejores, como la de Ciura, rinden bastante más en la práctica. Ordena en el lugar, pero no es estable, porque un salto largo puede llevar un valor más allá de otro igual.",
      tempLabel: "Mismo grupo de salto",
    },
    quick: {
      title: "Quick Sort",
      shortDescription:
        "Toma un pivote, junta adelante lo que es menor, lo deja en su lugar definitivo y repite la idea a cada lado. O(n log n) típico, O(n²) con pivotes malos.",
      longDescription:
        "Esta versión usa el esquema de Lomuto con el último valor como pivote. Un recorrido de izquierda a derecha junta adelante cada valor menor que el pivote, y después el pivote se coloca justo detrás de ese bloque, en su posición final. Los dos lados se ordenan de la misma forma, de manera recursiva. Cuando los pivotes parten el arreglo cerca de la mitad, la recursión tiene unos log n niveles y cada nivel hace O(n) trabajo, lo que da O(n log n). Este pivote es una mala elección con entradas ya ordenadas o invertidas: cada partición deja un lado vacío, la recursión llega a n niveles y la ejecución hace O(n²) comparaciones. Las bibliotecas reales lo evitan con la mediana de tres o con pivotes aleatorios. No es estable.",
      tempLabel: "Menor que el pivote",
    },
    merge: {
      title: "Merge Sort",
      shortDescription:
        "Divide el arreglo a la mitad hasta que cada pedazo tiene un solo valor y después mezcla los pedazos ordenados. O(n log n) con cualquier entrada.",
      longDescription:
        "Mezclar dos listas ordenadas es fácil: compara sus primeros valores, toma el menor, repite y al final copia lo que sobra. Merge Sort se apoya en eso: divide el arreglo a la mitad hasta que cada pedazo es un solo valor (ordenado por definición) y mezcla los pedazos de a pares hacia arriba. Hay unos log₂ n niveles de división y cada nivel mezcla n valores en total, así que tarda O(n log n) tanto si la entrada está ordenada como invertida o aleatoria. Tomar del pedazo izquierdo en los empates mantiene el orden de los valores iguales, así que es estable, y por eso es la base de ordenamientos como Timsort. El precio es un espacio auxiliar de n casillas para mezclar.",
      tempLabel: "Mezclado",
    },
    heap: {
      title: "Heap Sort",
      shortDescription:
        "Arma un max-heap para que el máximo quede en el índice 0, lo manda detrás del montículo, hunde la nueva cima y repite. O(n log n), en el lugar.",
      longDescription:
        "Un montículo máximo es un árbol binario guardado en el propio arreglo: los hijos de la posición i están en 2i + 1 y 2i + 2, y cada padre es al menos tan grande como sus dos hijos. Construirlo desde cero cuesta O(n). Desde ahí el máximo siempre está en el índice 0: se intercambia con el último valor del montículo, el montículo se achica en uno y la nueva cima se hunde hasta que vuelve a cumplirse la regla del padre, en O(log n). Repetir eso n veces ordena el arreglo en O(n log n) con cualquier entrada y sin memoria extra. Los intercambios saltan de un extremo al otro, así que no es estable, y su acceso disperso a la memoria lo hace en la práctica más lento que Quick Sort.",
    },
    radix: {
      title: "Radix Sort",
      shortDescription:
        "Ordena enteros de a un dígito, empezando por el menos significativo, sin comparar nunca dos valores entre sí.",
      longDescription:
        "Cada pasada reparte los valores en diez cubetas según un dígito decimal, primero las unidades, después las decenas, después las centenas, y los vuelve a leer en el orden de las cubetas. La clave es que cada pasada es estable: los valores con el mismo dígito actual conservan el orden que les dieron las pasadas anteriores, así que tras la pasada del dígito más significativo todo el arreglo queda ordenado. Con d dígitos y base b (aquí 10), hace d pasadas de O(n + b) trabajo, O(d·(n + b)) en total, y necesita O(n + b) de memoria extra para las cubetas. Como nunca compara dos valores, el límite de O(n log n) de los ordenamientos por comparación no se aplica, pero solo sirve para claves que se dividen en dígitos, como enteros o cadenas de largo fijo.",
      tempLabel: "Ubicado en esta pasada",
    },
  },
});

export const sortingAlgorithms = Object.fromEntries(
  (Object.keys(data) as Algorithm[]).map((id) => [id, { ...text[id], ...data[id] }])
) as Record<Algorithm, AlgorithmDetails>;

/** What the race view is and what to watch for: next to the racers, in the articles and in search results. */
export const raceDescription = localized({
  en: "Every lane gets an identical copy of the array, and the clock ticks once per comparison, swap or write. The lane that finishes first did the least work, not merely the least waiting.",
  es: "Cada carril recibe una copia idéntica del arreglo, y el reloj avanza una vez por comparación, intercambio o escritura. El carril que termina primero hizo menos trabajo, no solo esperó menos.",
});

/** How many sorting algorithms the site has: text that says the number reads it from here, so it never goes stale. */
export const ALGORITHM_COUNT = Object.keys(sortingAlgorithms).length;

const WORDS = localized({
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"],
  es: ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"],
});

/** The number in words up to twelve ("nine", "nueve"), as digits above: how running text should say it. */
export const inWords = (n: number): string => WORDS[n] ?? String(n);

/** The word with its first letter upper-cased, to start a sentence with it. */
export const capitalized = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
