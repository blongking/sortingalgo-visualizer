import { HOME, MODULES } from "@/routes";
import { ChevronDownIcon } from "@radix-ui/react-icons";
import * as Popover from "@radix-ui/react-popover";
import { useState } from "react";
import { useModuleUI } from "@/modules";
import { manifests } from "@/modules/manifests";
import { useStore } from "@/store";
import { navigate } from "@/urlSync";
import { cn } from "@/utils/cn";
import { Drawer, DrawerSheet, DrawerTrigger } from "./ui/drawer";
import { ListItem } from "./ui/list-item";
import { popoverClass } from "./ui/popover";
import { SortMark } from "./ui/sort-mark";
import { LanguageRow } from "./LanguageSwitch";
import { localized } from "@/i18n";

const text = localized({
  en: {
    modules: "Modules",
    home: "SortingAlgo home",
    modulePill: (title: string) => `Module: ${title}. Change`,
  },
  es: {
    modules: "Módulos",
    home: "Inicio de SortingAlgo",
    modulePill: (title) => `Módulo: ${title}. Cambiar`,
  },
});

const logoClass =
  "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-background transition-opacity hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Every module to switch to (sorting's is home), and the language. */
const ModuleList = ({ onPick }: { onPick: () => void }) => {
  const current = useStore((s) => s.module);
  return (
    <nav aria-label={text.modules} className="flex flex-col gap-1">
      {MODULES.map((id) => (
        <ListItem
          key={id}
          selected={id === current}
          onClick={() => {
            if (id !== current) navigate({ module: id, page: "start" });
            onPick();
          }}
        >
          <span className="flex-1">{manifests[id].landing.title}</span>
          <span className="font-mono text-xs font-normal text-foreground/60">{manifests[id].landing.count}</span>
        </ListItem>
      ))}
      <div className="my-1 h-px bg-edge" />
      <LanguageRow />
    </nav>
  );
};

const useModuleTitle = () => useModuleUI().title;

/** Desktop: the logo (home) and the module, which opens the list of modules. */
export const ModuleMenu = ({ className }: { className?: string }) => {
  const [open, setOpen] = useState(false);
  const title = useModuleTitle();
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button
        type="button"
        aria-label={text.home}
        title={text.home}
        onClick={() => navigate(HOME)}
        className={logoClass}
      >
        <SortMark />
      </button>
      {/* Modal: focus stays in the list until it closes, then goes back to the pill. */}
      <Popover.Root open={open} onOpenChange={setOpen} modal>
        <Popover.Trigger
          aria-label={text.modulePill(title)}
          className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-line/70 px-4 text-[15px] font-semibold text-foreground transition-colors hover:bg-accent data-[state=open]:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        >
          {title}
          <ChevronDownIcon className="h-4 w-4 text-foreground/60" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={8} className={cn(popoverClass, "w-72")}>
            <ModuleList onPick={() => setOpen(false)} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
};

/** Phones and tablets: the logo opens the list of modules in a sheet, so it takes no row of its own. */
export const ModuleButton = () => {
  const [open, setOpen] = useState(false);
  const title = useModuleTitle();
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger aria-label={text.modulePill(title)} className={logoClass}>
        <SortMark />
      </DrawerTrigger>
      <DrawerSheet title={text.modules}>
        <ModuleList onPick={() => setOpen(false)} />
      </DrawerSheet>
    </Drawer>
  );
};
