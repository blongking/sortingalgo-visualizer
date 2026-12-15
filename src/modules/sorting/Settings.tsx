import { useShallow } from "zustand/react/shallow";
import { useStore } from "@/store";
import { localized } from "@/i18n";
import { Field } from "@/components/Settings/Field";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented";
import { StepSlider } from "@/components/ui/slider";
import { inputOrders } from "./inputOrders";
import { displayModes } from "./displayModes";
import { gapLabels, gapRules } from "./shellGaps";
import { pivotLabels, pivotRules } from "./pivotRules";
import { sizesFor } from "./sizesMap";
import { shapeOf, paletteOf } from "./slice";
import type { DisplayMode, InputOrder, GapRule, Palette, PivotRule, ShowShape } from "./types";

const text = localized({
  en: {
    sizeHelp: (limit: number) =>
      `Small arrays are easier to follow; large ones show how algorithms scale. Numbers mode fits up to ${limit}.`,
    // Under each display in its list, and under the field (Display, or Show's Shape) for the one picked.
    displayHelp: {
      bars: "Value is a bar's height.",
      numbers: "Value is the number on each tile.",
      wheel: "Value is a wedge's length.",
      spiral: "Value is the distance from the centre.",
      dots: "Value is a dot's height.",
    } as Record<DisplayMode, string>,
    items: (size: number) => `${size} items`,
    arraySize: "Array size",
    input: "Input",
    pivot: "Pivot",
    gaps: "Gaps",
    passes: "Passes",
    stopEarly: "Stop early",
    everyPass: "Every pass",
    display: "Display",
    bars: "Bars",
    numbers: "Numbers",
    shape: "Shape",
    wheel: "Wheel",
    spiral: "Spiral",
    dots: "Dots",
    colours: "Colours",
    state: "State",
    rainbow: "Rainbow",
  },
  es: {
    sizeHelp: (limit) =>
      `Pocos se siguen mejor; muchos muestran cómo escala cada uno. Números admite hasta ${limit}.`,
    displayHelp: {
      bars: "El valor es la altura de la barra.",
      numbers: "El valor es el número de cada ficha.",
      wheel: "El valor es el largo de la cuña.",
      spiral: "El valor es la distancia al centro.",
      dots: "El valor es la altura del punto.",
    },
    items: (size) => `${size} elementos`,
    arraySize: "Tamaño del arreglo",
    input: "Orden inicial",
    pivot: "Pivote",
    gaps: "Saltos",
    passes: "Pasadas",
    stopEarly: "Parar antes",
    everyPass: "Todas",
    display: "Vista",
    bars: "Barras",
    numbers: "Números",
    shape: "Forma",
    wheel: "Rueda",
    spiral: "Espiral",
    dots: "Puntos",
    colours: "Colores",
    state: "Estado",
    rainbow: "Arcoíris",
  },
});

const useSettings = () =>
  useStore(
    useShallow((s) => ({
      size: s.sorting.size,
      setSize: s.actions.sorting.setSize,
      inputOrder: s.sorting.inputOrder,
      setInputOrder: s.actions.sorting.setInputOrder,
      displayMode: s.sorting.displayMode,
      setDisplayMode: s.actions.sorting.setDisplayMode,
      shape: shapeOf(s.sorting),
      isShow: s.sorting.show && s.view === "single",
      showShape: s.sorting.showShape,
      setShowShape: s.actions.sorting.setShowShape,
      palette: paletteOf(s.sorting),
      setPalette: s.actions.sorting.setPalette,
      // Only quick sort has a pivot to choose, and only the single view plays it (race lanes take the default).
      hasPivot: s.sorting.algorithm === "quick" && s.view !== "race",
      hasGaps: s.sorting.algorithm === "shell" && s.view !== "race",
      gaps: s.sorting.gaps,
      setGaps: s.actions.sorting.setGaps,
      hasEarlyExit: s.sorting.algorithm === "bubble" && s.view !== "race",
      earlyExit: s.sorting.earlyExit,
      setEarlyExit: s.actions.sorting.setEarlyExit,
      pivot: s.sorting.pivot,
      setPivot: s.actions.sorting.setPivot,
      isMobile: s.isMobile,
      isRace: s.view === "race",
    }))
  );

const sizeHelp = text.sizeHelp;
const displayHelp = text.displayHelp;

// The pickers: shared by the phone settings sheet and the desktop toolbar.

const SizePicker = () => {
  const s = useSettings();
  return (
    <StepSlider
      label={text.arraySize}
      values={sizesFor(s.shape, s.isMobile)}
      value={s.size}
      onChange={s.setSize}
      valueText={text.items}
    />
  );
};

/** How the array starts out, as one closed field; each order in the list says what it's for. */
const InputPicker = () => {
  const s = useSettings();
  return (
    <Select
      label={text.input}
      value={s.inputOrder}
      onChange={(order) => s.setInputOrder(order as InputOrder)}
      groups={[
        {
          options: (Object.keys(inputOrders) as InputOrder[]).map((order) => ({
            value: order,
            label: inputOrders[order].label,
            description: inputOrders[order].description,
          })),
        },
      ]}
    />
  );
};

/** Bubble sort's early exit: stop after a pass with no swaps, or make every pass, which is always the worst case's comparisons. */
const PassesPicker = () => {
  const s = useSettings();
  return (
    <SegmentedControl<"early" | "all">
      label={text.passes}
      options={[
        { value: "early", label: text.stopEarly },
        { value: "all", label: text.everyPass },
      ]}
      value={s.earlyExit ? "early" : "all"}
      onChange={(value) => s.setEarlyExit(value === "early")}
    />
  );
};

/** Shell sort's gap sequence, as one closed field; each says how it does in the worst case. */
const GapPicker = () => {
  const s = useSettings();
  return (
    <Select
      label={text.gaps}
      value={s.gaps}
      onChange={(rule) => s.setGaps(rule as GapRule)}
      groups={[{ options: gapRules.map((rule) => ({ value: rule, label: gapLabels[rule].label, description: gapLabels[rule].description })) }]}
    />
  );
};

/** Quick sort's pivot rule, as one closed field; each rule says what it's for. */
const PivotPicker = () => {
  const s = useSettings();
  return (
    <Select
      label={text.pivot}
      value={s.pivot}
      onChange={(rule) => s.setPivot(rule as PivotRule)}
      groups={[
        {
          options: pivotRules.map((rule) => ({ value: rule, label: pivotLabels[rule].label, description: pivotLabels[rule].description })),
        },
      ]}
    />
  );
};

/**
 * Five displays don't fit one row of segments in the side panel ("Números" and "Puntos" run over),
 * so they're a select (UX.md rule 10), and each says how it shows a value.
 */
const DisplayPicker = () => {
  const s = useSettings();
  return (
    <Select
      label={text.display}
      value={s.displayMode}
      onChange={(mode) => mode !== s.displayMode && s.setDisplayMode(mode as DisplayMode)}
      groups={[
        {
          options: displayModes.map((mode) => ({ value: mode, label: text[mode], description: displayHelp[mode] })),
        },
      ]}
    />
  );
};

const ShapePicker = () => {
  const s = useSettings();
  return (
    <SegmentedControl<ShowShape>
      label={text.shape}
      options={[
        { value: "bars", label: text.bars },
        { value: "wheel", label: text.wheel },
        { value: "spiral", label: text.spiral },
        { value: "dots", label: text.dots },
      ]}
      value={s.showShape}
      onChange={(shape) => shape !== s.showShape && s.setShowShape(shape)}
    />
  );
};

const PalettePicker = () => {
  const s = useSettings();
  return (
    <SegmentedControl<Palette>
      label={text.colours}
      options={[
        { value: "state", label: text.state },
        { value: "rainbow", label: text.rainbow },
      ]}
      value={s.palette}
      onChange={(palette) => palette !== s.palette && s.setPalette(palette)}
    />
  );
};

/** Sorting's settings: array size, how it starts out and how it's drawn. */
export const SortingSettings = () => {
  const s = useSettings();
  return (
    <div className="flex flex-col gap-6">
      <Field label={text.arraySize} help={sizeHelp(Math.max(...sizesFor("numbers", s.isMobile)))}>
        <SizePicker />
      </Field>
      {/* Quick sort's and bubble sort's extra field takes the room of the Input and Display help lines (their lists say it too): UX.md rule 14. */}
      <Field label={text.input} help={s.hasPivot || s.hasEarlyExit || s.hasGaps ? undefined : inputOrders[s.inputOrder].description}>
        <InputPicker />
      </Field>
      {s.hasPivot && (
        <Field label={text.pivot}>
          <PivotPicker />
        </Field>
      )}
      {s.hasGaps && (
        <Field label={text.gaps}>
          <GapPicker />
        </Field>
      )}
      {s.hasEarlyExit && (
        <Field label={text.passes}>
          <PassesPicker />
        </Field>
      )}
      {/* Race lanes always draw bars in state colours. */}
      {!s.isRace &&
        (s.isShow ? (
          <Field label={text.shape} help={displayHelp[s.showShape]}>
            <ShapePicker />
          </Field>
        ) : (
          <Field label={text.display} help={s.hasPivot || s.hasEarlyExit || s.hasGaps ? undefined : displayHelp[s.displayMode]}>
            <DisplayPicker />
          </Field>
        ))}
      {!s.isRace && (
        // No help line: the settings must fit without scrolling (UX.md rule 14), and the two names say enough.
        <Field label={text.colours}>
          <PalettePicker />
        </Field>
      )}
    </div>
  );
};
