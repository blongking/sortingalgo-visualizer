import { localized } from "@/i18n";
import type { StructureAlgorithm, StructurePreset, StructureSize } from "./types";

type StructureText = {
  title: string;
  /** How the name reads mid-sentence ("How … works"), when that differs from the title. */
  named?: string;
  /** Short name for tight spots (pickers on phones). */
  short: string;
  shortDescription: string;
  longDescription: string;
  /** How long a search, insert or delete takes. */
  cost: string;
  /** What it guarantees about its shape, or what to watch for. */
  shape: string;
  /** The heading `shape` goes under. */
  shapeLabel: string;
};

/** Where it sits in the picker (the group's id; its label is translated where the picker is built). */
export type StructureGroup = "Trees" | "Heaps";

type StructureDetails = StructureText & { named: string; group: StructureGroup };

// Key order is the order shown in the UI.
const groups: Record<StructureAlgorithm, StructureGroup> = {
  bst: "Trees",
  avl: "Trees",
  heap: "Heaps",
};

const text = localized<Record<StructureAlgorithm, StructureText>>({
  en: {
    bst: {
      title: "Binary Search Tree",
      short: "BST",
      shortDescription: "Every node splits the values: smaller ones live in its left subtree, larger ones in its right. Search, insert and delete each follow one path down, so a tree's height sets its speed.",
      longDescription: "Start at the root and compare: if the target is smaller go left, if larger go right, and stop when you hit it or step off the tree. Inserting walks the same path and hangs the new value where the walk ended, so the shape depends entirely on the arrival order. Deleting has three cases. A leaf just goes. A node with one child is replaced by that child. A node with two children copies in its in-order successor, the leftmost value of its right subtree, and that successor node is removed instead, which always falls into one of the easy cases. Each operation costs one step per level, O(h) for a tree of height h. With random arrival the average depth of a node stays near 2 ln n ≈ 1.39 log₂ n, but values that arrive already sorted all hang off the same side, and the tree degenerates into a linked list with h = n.",
      cost: "O(log n) on average, O(n) worst",
      shape: "no guarantee: sorted input makes a list",
      shapeLabel: "Shape",
    },
    avl: {
      title: "AVL Tree",
      short: "AVL",
      shortDescription: "A binary search tree that rebalances itself: whenever one subtree of a node gets two levels taller than the other, a rotation lifts the taller side back up.",
      longDescription: "Georgy Adelson-Velsky and Evgenii Landis published it in 1962, making it the oldest self-balancing search tree. Each node stores its height, and its balance factor is the left subtree's height minus the right's; the invariant is that every balance factor stays at −1, 0 or +1. Insert and delete work as in a plain BST, then retrace the path back to the root updating heights. A node that reaches +2 or −2 is fixed by a rotation: if the heavy child leans the same way (left-left or right-right), one rotation at the node does it; if it leans the other way (left-right or right-left), first rotate the child, then the node. Rotations rewire three pointers and keep the in-order sequence intact, so the tree remains a valid search tree. The invariant caps the height at about 1.44 log₂ n, so search, insert and delete are O(log n) in the worst case, sorted input included.",
      cost: "O(log n), always",
      shape: "height ≤ 1.44 log₂ n",
      shapeLabel: "Shape",
    },
    heap: {
      title: "Min-Heap",
      short: "Heap",
      shortDescription: "Values kept in a flat array that doubles as a tree, each parent ≤ its two children. Index 0 always holds the minimum, so taking it is instant.",
      longDescription: "Because the tree is complete, filled level by level from the left, it needs no pointers: the node at index i has children at 2i + 1 and 2i + 2 and its parent at ⌊(i − 1)/2⌋. The min-heap rule only relates parents to children; siblings can be in any order. Insert appends the value at the next free slot and sifts it up, swapping with its parent while the parent is larger. Removing the minimum takes the root, moves the last value into the root's slot, and sifts it down, swapping with the smaller child while that child is smaller. A complete tree of n nodes is ⌊log₂ n⌋ levels tall, so both operations are O(log n), and peeking at the minimum is O(1). The weak ordering is the price: looking for an arbitrary value can mean scanning all n slots. That is why heaps back priority queues, event schedulers, Dijkstra's shortest paths and Heap Sort, which only ever need the next smallest (or largest) value.",
      cost: "insert and pop O(log n); find O(n)",
      shape: "complete: always as short as possible",
      shapeLabel: "Shape",
    },
  },
  es: {
    bst: {
      title: "Árbol binario de búsqueda",
      named: "el árbol binario de búsqueda",
      short: "BST",
      shortDescription: "Cada nodo divide los valores: los menores viven en su subárbol izquierdo y los mayores en el derecho. Buscar, insertar y borrar siguen un solo camino hacia abajo, así que la altura del árbol marca su velocidad.",
      longDescription: "Empieza en la raíz y compara: si el valor buscado es menor, ve a la izquierda; si es mayor, a la derecha; y para cuando lo encuentres o te salgas del árbol. Insertar recorre el mismo camino y cuelga el valor nuevo donde terminó el recorrido, así que la forma depende por completo del orden de llegada. Borrar tiene tres casos. Una hoja simplemente se va. Un nodo con un hijo se reemplaza por ese hijo. Un nodo con dos hijos copia a su sucesor en orden, el valor más a la izquierda de su subárbol derecho, y se elimina ese nodo sucesor, que siempre cae en uno de los casos fáciles. Cada operación cuesta un paso por nivel, O(h) para un árbol de altura h. Con llegadas aleatorias la profundidad promedio de un nodo queda cerca de 2 ln n ≈ 1,39 log₂ n, pero si los valores llegan ya ordenados, todos cuelgan del mismo lado y el árbol degenera en una lista enlazada con h = n.",
      cost: "O(log n) en promedio, O(n) en el peor caso",
      shape: "sin garantía: una entrada ordenada lo vuelve una lista",
      shapeLabel: "Forma",
    },
    avl: {
      title: "Árbol AVL",
      named: "el árbol AVL",
      short: "AVL",
      shortDescription: "Un árbol binario de búsqueda que se rebalancea solo: cuando un subárbol de un nodo queda dos niveles más alto que el otro, una rotación vuelve a subir el lado más alto.",
      longDescription: "Georgy Adelson-Velsky y Evgenii Landis lo publicaron en 1962, así que es el árbol de búsqueda autobalanceado más antiguo. Cada nodo guarda su altura, y su factor de balance es la altura del subárbol izquierdo menos la del derecho; la regla es que todo factor de balance quede en −1, 0 o +1. Insertar y borrar funcionan como en un BST simple y después recorren el camino de vuelta hasta la raíz actualizando alturas. Un nodo que llega a +2 o −2 se arregla con una rotación: si el hijo pesado se inclina hacia el mismo lado (izquierda-izquierda o derecha-derecha), basta una rotación en el nodo; si se inclina al otro lado (izquierda-derecha o derecha-izquierda), primero se rota el hijo y después el nodo. Las rotaciones cambian tres punteros y mantienen intacto el recorrido en orden, así que el árbol sigue siendo de búsqueda válido. La regla limita la altura a unos 1,44 log₂ n, y por eso buscar, insertar y borrar son O(log n) en el peor caso, incluso con entrada ordenada.",
      cost: "O(log n), siempre",
      shape: "altura ≤ 1,44 log₂ n",
      shapeLabel: "Forma",
    },
    heap: {
      title: "Montículo mínimo",
      named: "el montículo mínimo",
      short: "Montículo",
      shortDescription: "Valores en un arreglo plano que funciona como árbol, cada padre ≤ sus dos hijos. El índice 0 siempre tiene el mínimo, así que tomarlo es inmediato.",
      longDescription: "Como el árbol es completo, lleno nivel por nivel desde la izquierda, no necesita punteros: el nodo del índice i tiene sus hijos en 2i + 1 y 2i + 2 y su padre en ⌊(i − 1)/2⌋. La regla del montículo mínimo solo relaciona padres con hijos; los hermanos pueden estar en cualquier orden. Insertar agrega el valor en la siguiente casilla libre y lo hace subir, intercambiándolo con su padre mientras el padre sea mayor. Sacar el mínimo toma la raíz, mueve el último valor a la casilla de la raíz y lo hace bajar, intercambiándolo con el hijo menor mientras ese hijo sea menor. Un árbol completo de n nodos tiene ⌊log₂ n⌋ niveles, así que las dos operaciones son O(log n), y mirar el mínimo es O(1). El precio es un orden débil: buscar un valor cualquiera puede obligar a revisar las n casillas. Por eso los montículos sostienen colas de prioridad, planificadores de eventos, los caminos mínimos de Dijkstra y Heap Sort, que solo necesitan el siguiente valor más pequeño (o más grande).",
      cost: "insertar y sacar O(log n); buscar O(n)",
      shape: "completo: siempre lo más bajo posible",
      shapeLabel: "Forma",
    },
  },
});

export const structures = Object.fromEntries(
  (Object.keys(groups) as StructureAlgorithm[]).map((id) => [
    id,
    { ...text[id], named: text[id].named ?? text[id].title, group: groups[id] },
  ])
) as Record<StructureAlgorithm, StructureDetails>;

export const structurePresetOptions = localized<{ value: StructurePreset; label: string; title: string }[]>({
  en: [
    { value: "example", label: "Example", title: "A hand-picked order that shows every kind of rotation" },
    { value: "random", label: "Random", title: "Shuffled values: a plain BST stays reasonably short" },
    { value: "ascending", label: "Ascending", title: "Sorted values: a plain BST turns into a list" },
  ],
  es: [
    { value: "example", label: "Ejemplo", title: "Un orden elegido a mano que muestra cada tipo de rotación" },
    { value: "random", label: "Aleatorio", title: "Valores mezclados: un BST simple queda razonablemente bajo" },
    { value: "ascending", label: "Ascendente", title: "Valores ordenados: un BST simple se vuelve una lista" },
  ],
});

export const structureSizeLabels: Record<StructureSize, string> = { small: "7", medium: "12", large: "20" };

export const structurePresetLabel = (preset: StructurePreset) =>
  structurePresetOptions.find((p) => p.value === preset)!.label;

