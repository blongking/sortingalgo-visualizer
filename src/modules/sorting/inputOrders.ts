import { localized } from "@/i18n";
import type { InputOrder } from "./types";

export const inputOrders = localized<Record<InputOrder, { label: string; description: string }>>({
  en: {
    random: { label: "Random", description: "Shuffled values: the typical case." },
    nearlySorted: { label: "Nearly sorted", description: "Sorted, then a handful of neighbouring pairs swapped: where adaptive sorts like Insertion shine." },
    reversed: { label: "Reversed", description: "Largest first: the worst case for many algorithms." },
    sorted: { label: "Sorted", description: "Already in order: shows which algorithms notice." },
    fewUnique: { label: "Few unique", description: "Just five values, each used many times over: watch what each sort does with ties." },
  },
  es: {
    random: { label: "Aleatorio", description: "Valores mezclados: el caso típico." },
    nearlySorted: { label: "Casi ordenado", description: "Ordenado, con unos pocos pares vecinos intercambiados: donde brillan los adaptativos como Insertion." },
    reversed: { label: "Invertido", description: "El más grande primero: el peor caso para muchos algoritmos." },
    sorted: { label: "Ordenado", description: "Ya está en orden: muestra qué algoritmos se dan cuenta." },
    fewUnique: { label: "Pocos distintos", description: "Solo cinco valores, cada uno repetido muchas veces: mira qué hace cada ordenamiento con los empates." },
  },
});
