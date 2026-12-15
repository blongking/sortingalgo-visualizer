import { Cross2Icon } from "@radix-ui/react-icons";
import { useState, type ComponentType, type ReactNode } from "react";
import { useStore } from "@/store";
import { useTourHint } from "./tourHintState";
import { cn } from "@/utils/cn";
import { Button } from "./ui/button";
import { localized } from "@/i18n";

const text = localized({
  en: {
    newHere: "New here?",
    takeTour: "Take the tour",
    hide: "Hide this tip",
  },
  es: {
    newHere: "¿Primera vez?",
    takeTour: "Hacer el recorrido",
    hide: "Ocultar este aviso",
  },
});

/**
 * One line offering the guided tour to a first-time visitor: a button that starts it and a ✕ that hides
 * the tip for good. It lives where the tour is offered (the shortcuts help, About), never on the page, so
 * nothing above the stage changes (UX.md rule 1). `Close` closes the layer it sits in as the tour starts.
 */
export const TourHint = ({
  onHide,
  Close,
  className,
}: {
  /** After the ✕: the layer moves focus to what takes the tip's place. */
  onHide?: () => void;
  Close?: ComponentType<{ asChild?: boolean; children: ReactNode }>;
  className?: string;
}) => {
  const openTour = useStore((s) => s.openTour);
  const { hide } = useTourHint();
  const start = (
    <Button size="sm" className="shrink-0" onClick={openTour}>
      {text.takeTour}
    </Button>
  );
  return (
    <div data-tour-hint className={cn("flex items-center gap-2 text-sm", className)}>
      <span className="min-w-0 truncate text-foreground/80">{text.newHere}</span>
      {Close ? <Close asChild>{start}</Close> : start}
      <Button
        variant="ghost"
        size="icon"
        className="ml-auto h-9 w-9 shrink-0"
        aria-label={text.hide}
        title={text.hide}
        onClick={() => {
          hide();
          onHide?.();
        }}
      >
        <Cross2Icon />
      </Button>
    </div>
  );
};

/**
 * Where About offers the tour: the tip for a first-time visitor, otherwise the plain link (`link`).
 * After the ✕ the link takes the tip's place and gets the focus, so it isn't lost in the layer.
 */
export const TourOffer = ({
  link,
  Close,
}: {
  link: (props: { autoFocus?: boolean }) => ReactNode;
  Close: ComponentType<{ asChild?: boolean; children: ReactNode }>;
}) => {
  const { show } = useTourHint();
  const [hiddenHere, setHiddenHere] = useState(false);
  return show ? <TourHint Close={Close} onHide={() => setHiddenHere(true)} /> : link({ autoFocus: hiddenHere });
};
