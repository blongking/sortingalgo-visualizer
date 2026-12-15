import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { selectFrame, selectGameQuestion, selectGuessPlaying, selectLastIndex, useStore } from "@/store";
import { ArrayCanvas } from "./ArrayCanvas";
import { FinishSummary } from "./FinishSummary";
import { RoundHint } from "./RunInfo";
import { paletteOf, shapeOf } from "./slice";
import { useShowSound } from "./useShowSound";
import { useArrival } from "./useArrival";
import { useSortingAnalytics } from "./useSortingAnalytics";
import { localized } from "@/i18n";

const text = localized({
  en: {
    sorted: "The array is sorted.",
    comparing: (a: number, b: number) => `Comparing ${a} and ${b}.`,
    values: (values: string) => ` Values left to right: ${values}.`,
    label: (items: number, step: number, last: number, detail: string) =>
      `Array of ${items} items, step ${step} of ${last}. ${detail}`,
  },
  es: {
    sorted: "El arreglo está ordenado.",
    comparing: (a, b) => `Comparando ${a} y ${b}.`,
    values: (values) => ` Valores de izquierda a derecha: ${values}.`,
    label: (items, step, last, detail) =>
      `Arreglo de ${items} elementos, paso ${step} de ${last}. ${detail}`,
  },
});

export const AlgorithmVisualizer = () => {
  const { frame, values, frameIndex, lastIndex, arrayId, shape, palette, isShow, labels, labelAll } = useStore(
    useShallow((s) => ({
      frame: selectFrame(s),
      values: s.sorting.run.values,
      frameIndex: s.frameIndex,
      lastIndex: selectLastIndex(s),
      arrayId: s.sorting.inputId,
      shape: shapeOf(s.sorting),
      palette: paletteOf(s.sorting),
      isShow: s.sorting.show,
      labels: selectGameQuestion(s)?.labels,
      labelAll: selectGuessPlaying(s),
    }))
  );
  const finished = frameIndex > 0 && frameIndex === lastIndex;
  // While a question waits, only its bars are lit: the pair compared just before would point elsewhere.
  const shown = useMemo(() => (labels ? { ...frame, active: [...labels] } : frame), [frame, labels]);
  useShowSound(isShow, frame, values, finished);
  useArrival();
  useSortingAnalytics();

  // The canvas is a picture to screen readers, so describe the current step in words.
  const describe = () => {
    if (finished) return text.sorted;
    if (shown.active.length === 2) {
      const [a, b] = shown.active.map((id) => values[id]);
      return text.comparing(a, b);
    }
    return "";
  };
  // Guess mode shows every value on the bars; say them too, so a question can be answered by ear.
  const valuesInOrder = labelAll ? text.values(frame.order.map((id) => values[id]).join(", ")) : "";

  // Full bleed: the bars sit on the page itself, with no panel around them.
  return (
    <div data-tour="bars" className="relative flex h-full min-h-0 min-w-0 flex-col">
      <ArrayCanvas
        frame={shown}
        values={values}
        mode={shape}
        palette={palette}
        glow={isShow}
        celebrate={finished}
        runId={arrayId}
        annotate={!isShow}
        labels={labels}
        labelAll={labelAll}
        label={text.label(values.length, frameIndex, lastIndex, `${describe()}${valuesInOrder}`)}
      />
      {/* Phones have no legend: say how a wheel or spiral reads, until the finish summary takes the band. */}
      {!isShow && !finished && (shape === "wheel" || shape === "spiral") && (
        <RoundHint className="absolute left-2 top-2 md:hidden" />
      )}
      {/* In the empty band above the tallest bars (they reach 80% of the height). */}
      <FinishSummary className="absolute inset-x-2 top-2 flex justify-center" />
    </div>
  );
};
