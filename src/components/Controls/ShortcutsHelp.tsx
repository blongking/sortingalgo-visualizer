import { KeyboardIcon } from "@radix-ui/react-icons";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";
import { Button } from "../ui/button";
import { useFocusTrap } from "../ui/focus-trap";
import { SegmentedControl } from "../ui/segmented";
import { restoreShortcutsPreference, useShortcutsPreference } from "./shortcutsPreference";
import { TourHint } from "../TourHint";
import { useTourHint } from "../tourHintState";
import { localized } from "@/i18n";

const text = localized({
  en: {
    space: "Space",
    playPause: "Play or pause",
    step: "Step back or forward",
    newArray: "New array",
    help: "Show this help",
    title: "Keyboard shortcuts",
    titleHint: "Keyboard shortcuts (?)",
    tour: "Take the tour",
    close: "Close",
    singleKey: "Single-key shortcuts",
    on: "On",
    off: "Off",
    offHint: "Off: these keys do nothing, so they can't be set off by accident. The page's buttons still work.",
  },
  es: {
    space: "Espacio",
    playPause: "Reproducir o pausar",
    step: "Paso atrás o adelante",
    newArray: "Nuevo arreglo",
    help: "Mostrar esta ayuda",
    title: "Atajos de teclado",
    titleHint: "Atajos de teclado (?)",
    tour: "Hacer el recorrido",
    close: "Cerrar",
    singleKey: "Atajos de una tecla",
    on: "Sí",
    off: "No",
    offHint: "Desactivados: estas teclas no hacen nada, así que no se activan por accidente. Los botones siguen funcionando.",
  },
});

const shortcuts: [keys: string[], action: string][] = [
  [[text.space], text.playPause],
  [["←", "→"], text.step],
  [["R"], text.newArray],
  [["?"], text.help],
];

/**
 * Keyboard shortcuts in a native modal dialog: the page behind is inert, Esc closes it and focus goes
 * back to what had it. The switch to turn the single-key shortcuts off (WCAG 2.1.4) lives here, where a
 * keyboard user looking for them lands.
 */
export const ShortcutsHelp = () => {
  const isOpen = useStore((s) => s.isHelpOpen);
  const setOpen = useStore((s) => s.setHelpOpen);
  const openTour = useStore((s) => s.openTour);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const shortcutsOn = useShortcutsPreference((s) => s.on);
  const setShortcutsOn = useShortcutsPreference((s) => s.set);
  // A first-time visitor gets the tour offered at the top; after its ✕, the tour button below takes the focus.
  const { show: showHint } = useTourHint();
  const [hintHiddenHere, setHintHiddenHere] = useState(false);

  useEffect(restoreShortcutsPreference, []);
  // Browsers let Tab leave a modal <dialog> for their own toolbar; keep it on the page. Before the effect
  // that opens the dialog, so it notes what had focus first.
  useFocusTrap(dialogRef, { active: isOpen });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <>
      {/* Keyboards are rare on touch screens, so the button only shows on wide layouts. */}
      <Button
        variant="ghost"
        size="icon"
        className="hidden lg:inline-flex"
        aria-label={text.title}
        aria-keyshortcuts="Shift+/"
        title={text.titleHint}
        onClick={() => setOpen(true)}
      >
        <KeyboardIcon />
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby="shortcuts-title"
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === dialogRef.current && setOpen(false)}
        className="m-auto w-full max-w-sm rounded-3xl border border-edge bg-surface p-6 text-foreground shadow-xl backdrop:bg-scrim"
      >
        <h2 id="shortcuts-title" className="mb-4 text-xl font-semibold">
          {text.title}
        </h2>
        {showHint && <TourHint className="-mt-2 mb-4" onHide={() => setHintHiddenHere(true)} />}
        <dl className="flex flex-col gap-3 text-sm">
          {shortcuts.map(([keys, action]) => (
            <div key={action} className="flex items-center justify-between gap-4">
              <dt className="text-foreground/80">{action}</dt>
              <dd className="flex gap-1">
                {keys.map((key) => (
                  <kbd key={key} className="min-w-7 rounded-md border border-line px-1.5 py-0.5 text-center font-mono text-xs">
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span aria-hidden className="font-semibold">
              {text.singleKey}
            </span>
            <SegmentedControl<"on" | "off">
              label={text.singleKey}
              options={[
                { value: "on", label: text.on },
                { value: "off", label: text.off },
              ]}
              value={shortcutsOn ? "on" : "off"}
              onChange={(value) => setShortcutsOn(value === "on")}
              compact
            />
          </div>
          {!shortcutsOn && <p className="text-xs text-foreground/70">{text.offHint}</p>}
        </div>
        <form method="dialog" className="mt-6 flex justify-end gap-2">
          {!showHint && (
            <Button variant="ghost" size="sm" className="mr-auto" onClick={openTour} autoFocus={hintHiddenHere}>
              {text.tour}
            </Button>
          )}
          <Button size="sm">{text.close}</Button>
        </form>
      </dialog>
    </>
  );
};
