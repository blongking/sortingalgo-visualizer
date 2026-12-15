<div align="center">

<img src="public/icon.svg" width="72" alt="" />

# SortingAlgo

**Algoritmos de ordenamiento, movimiento a movimiento.**

Mira cómo se ejecutan los algoritmos de ordenamiento paso a paso, hazlos competir con el mismo arreglo y pon a prueba lo que entendiste. Gratis y sin nada bloqueado.

[sortingalgo.com/es](https://sortingalgo.com/es) · [Read in English](README.md)

[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE.txt)

</div>

<a href="https://sortingalgo.com/es/race?size=40&input=random&mode=bars&seed=1t56tk2&race=insertion,bubble,quick,merge&speed=4x"><img src="docs/readme/sorting.gif" alt="Insertion, Bubble, Quick y Merge Sort compitiendo con el mismo arreglo" /></a>

## Qué hay

- **Nueve ordenamientos:** Selection, Insertion, Bubble, Cocktail Shaker, Shell, Quick, Merge, Heap y Radix, de 10 a 400 elementos, en la raíz del sitio (`/es/quick-sort`).
- **Paso a paso:** reproduce, pausa, avanza y retrocede, o arrastra a cualquier punto de la ejecución.
- **El código, resaltado:** pseudocódigo con la línea que se ejecuta resaltada, y cada paso explicado con palabras simples.
- **Carreras:** de dos a cuatro ordenamientos con el mismo arreglo y el mismo reloj de operaciones, para ver cuál hace de verdad menos trabajo (`/es/race`).
- **Modo adivinar:** la reproducción se detiene antes de un momento clave y pregunta qué pasa después, con puntaje y racha.
- **Comparte cualquier ejecución:** el enlace lleva el arreglo y los ajustes exactos, así que otros ven lo mismo que tú.
- **Páginas de conceptos** en `/es/learn`: montículo binario, árbol binario de búsqueda (con el balanceo AVL), orden topológico y Kruskal.
- **En español e inglés**, en teléfonos, tabletas y escritorio, con atajos de teclado, texto para lectores de pantalla en cada paso y soporte para movimiento reducido.

## Ejecutar en local

```bash
git clone https://github.com/blongking/sortingalgo-visualizer.git && cd sortingalgo-visualizer
pnpm install
pnpm dev   # http://localhost:5173
```

Necesita Node 24+ y pnpm. Comandos, pruebas y reglas para los cambios: [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE.txt)
