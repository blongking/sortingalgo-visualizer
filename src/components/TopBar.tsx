import { ChevronDownIcon, InfoCircledIcon } from "@radix-ui/react-icons";
import * as Popover from "@radix-ui/react-popover";
import { useState, type ComponentProps, type ReactNode } from "react";
import { useModuleUI } from "@/modules";
import { MAX_RACERS, useStore } from "@/store";
import { cn } from "@/utils/cn";
import { AlgorithmList } from "./AlgorithmList";
import { ShortcutsHelp } from "./Controls/ShortcutsHelp";
import { RacerList } from "./Race/RacerPicker";
import { ModuleMenu } from "./ModuleSwitcher";
import { ShareButton } from "./ShareButton";
import { StageInfo } from "./StageInfo";
import { LanguageButton } from "./LanguageSwitch";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./ui/button";
import { popoverClass } from "./ui/popover";
import { ViewSwitch } from "./ViewSwitch";
import { GameToggle } from "./Game";
import { TourOffer } from "./TourHint";
import { localized } from "@/i18n";

const text = localized({
  en: {
    algorithm: "Algorithm: ",
    change: ". Change",
    race: "Race",
    racers: (count: number) => `${count} racers`,
    racersMax: (max: number) => `, up to ${max}. Change`,
    takeTour: "Take the tour",
    about: (title: string) => `About ${title}`,
    howItWorks: "How it works",
  },
  es: {
    algorithm: "Algoritmo: ",
    change: ". Cambiar",
    race: "Carrera",
    racers: (count) => `${count} ${count === 1 ? "competidor" : "competidores"}`,
    racersMax: (max) => `, hasta ${max}. Cambiar`,
    takeTour: "Hacer el recorrido",
    about: (title) => `Acerca de ${title}`,
    howItWorks: "Cómo funciona",
  },
});

/**
 * A pill that names what's on stage and opens the list to change it. Its name is what it shows, with
 * the rest said only to screen readers (`before`, `after`), so speech control users can say what they see
 * (WCAG 2.5.3). The list is modal: focus stays in it until it closes, then goes back to the pill.
 */
const PickerPill = ({
  label,
  children,
  open,
  onOpenChange,
  before,
  after,
  hint,
}: {
  label: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  before?: string;
  after: string;
  /** Lets the guided tour point at this pill. */
  hint?: string;
}) => (
  <Popover.Root open={open} onOpenChange={onOpenChange} modal>
    <Popover.Trigger
      data-tour={hint}
      className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-edge bg-surface pl-5 pr-4 text-lg font-semibold text-foreground transition-colors hover:bg-accent data-[state=open]:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
    >
      {before && <span className="sr-only">{before}</span>}
      {label}
      <span className="sr-only">{after}</span>
      <ChevronDownIcon aria-hidden className="h-4 w-4 text-foreground/60" />
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content align="start" sideOffset={8} className={cn(popoverClass, "max-h-[min(36rem,var(--radix-popover-content-available-height))] w-72 overflow-y-auto")}>
        {children}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
);

const AlgorithmPicker = () => {
  const { about, algorithms, current } = useModuleUI();
  const title = useStore((s) => about(s).title);
  const id = useStore(current);
  const short = algorithms.flatMap((g) => g.items).find((item) => item.id === id)?.short;
  const [open, setOpen] = useState(false);
  // Long names give way to the short one until there's room.
  const label =
    short && title.length > 20 ? (
      <>
        {/* The short name is what shows, so it's in the name too, after the full one. */}
        <span className="2xl:hidden">
          <span className="sr-only">{title}, </span>
          {short}
        </span>
        <span className="hidden 2xl:inline">{title}</span>
      </>
    ) : (
      title
    );
  return (
    <PickerPill label={label} before={text.algorithm} after={text.change} open={open} onOpenChange={setOpen} hint="picker">
      <AlgorithmList onPick={() => setOpen(false)} />
    </PickerPill>
  );
};

const RacersPicker = () => {
  const { race } = useModuleUI();
  const count = useStore((s) => race?.racers(s).length ?? 0);
  return (
    <PickerPill
      label={
        <>
          {text.race} <span className="font-normal text-foreground/60">· {text.racers(count)}</span>
        </>
      }
      after={text.racersMax(MAX_RACERS)}
    >
      <RacerList />
    </PickerPill>
  );
};

/** Reopens the guided tour from the about popover and sheet. */
export const TourLink = (props: ComponentProps<"button">) => {
  const openTour = useStore((s) => s.openTour);
  return (
    <button
      type="button"
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        openTour();
      }}
      className="tap-target relative self-start rounded-full text-sm font-semibold underline decoration-line underline-offset-4 hover:decoration-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
    >
      {text.takeTour}
    </button>
  );
};

/** The longer explanation, on demand, so the stage stays clear. */
const AboutButton = () => {
  const { about } = useModuleUI();
  const title = useStore((s) => (s.view === "race" ? text.race : about(s).title));
  return (
    <Popover.Root modal>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label={text.about(title)} title={text.howItWorks}>
          <InfoCircledIcon />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} className={cn(popoverClass, "w-[28rem] gap-4 p-6")}>
          <h2 className="text-xl font-semibold">{title}</h2>
          <StageInfo />
          {/* Closing the popover first, so the tour has the page to itself. */}
          <TourOffer
            Close={Popover.Close}
            link={(props) => (
              <Popover.Close asChild>
                <TourLink {...props} />
              </Popover.Close>
            )}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

/** One line next to the picker: how the algorithm scales, or what the race measures. */
const Summary = () => {
  const { summary, race } = useModuleUI();
  const line = useStore((s) => (s.view === "race" && race ? race.tagline : summary(s)));
  return <span className="hidden truncate font-mono text-xs text-foreground/60 xl:inline">{line}</span>;
};

/** Desktop: what's on stage (a pill to change it) on the left, the view and actions on the right. */
export const TopBar = ({ className }: { className?: string }) => {
  const view = useStore((s) => s.view);
  const { race, show } = useModuleUI();
  const hasRace = race !== undefined;
  const isShow = useStore((s) => show?.isOn(s) ?? false);
  return (
    <header className={cn("flex items-center gap-3", className)}>
      {/* Only the summary gives way when names run long (Spanish ones do). */}
      <ModuleMenu className="shrink-0" />
      <span aria-hidden className="shrink-0 text-line">
        /
      </span>
      {view === "race" ? <RacersPicker /> : <AlgorithmPicker />}
      <AboutButton />
      <Summary />
      <div className="ml-auto flex items-center gap-2">
        {/* Show has no guess mode: its sound takes the place. */}
        {isShow && show ? <show.Toggle /> : <GameToggle />}
        {hasRace && <ViewSwitch className={show ? "w-72" : "w-56"} />}
        <ShareButton iconOnly />
        <ThemeToggle />
        <LanguageButton />
        <ShortcutsHelp />
      </div>
    </header>
  );
};
