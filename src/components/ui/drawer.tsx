import { Slot } from "@radix-ui/react-slot";
import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
  type RefObject,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useSheets } from "./sheets";

// A modal sheet in two halves. This one is light and ships with the app: the open state, the trigger
// and the close buttons. The sheet itself (vaul, its focus trap and scroll lock) is ./drawer-sheet.tsx,
// which loads once the page is idle or when a sheet first opens, so it's never part of a page's first load.
const loadSheet = () => import("./drawer-sheet");
const LazySheet = lazy(loadSheet);

type DrawerState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Set once the sheet has opened: from then on it stays mounted, so vaul can animate it shut. */
  used: boolean;
  shouldScaleBackground: boolean;
  /** What had focus when the sheet opened (its trigger, usually): focus goes back there when it closes. */
  opener: RefObject<Element | null>;
};

const DrawerContext = createContext<DrawerState | null>(null);

const useDrawer = () => {
  const drawer = useContext(DrawerContext);
  if (!drawer) throw new Error("Drawer parts belong inside a <Drawer>");
  return drawer;
};

/**
 * Fetches the sheet ahead of time. Only a head start: if it fails (the page is being left, which aborts
 * the download in Safari, or the network is down), the sheet loads again when it opens.
 */
const preloadSheet = () => {
  loadSheet().catch(() => {});
};

/** Starts loading the sheet once the browser has nothing better to do. */
const usePreload = () => {
  useEffect(() => {
    if (typeof window.requestIdleCallback !== "function") {
      const timer = window.setTimeout(preloadSheet, 2000);
      return () => window.clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(preloadSheet, { timeout: 4000 });
    return () => window.cancelIdleCallback(idle);
  }, []);
};

/** A modal sheet. Opening it closes the non-modal one, so sheets never stack. */
const Drawer = ({
  open: controlled,
  onOpenChange,
  shouldScaleBackground = true,
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  shouldScaleBackground?: boolean;
  children: ReactNode;
}) => {
  const [uncontrolled, setUncontrolled] = useState(false);
  const open = controlled ?? uncontrolled;
  const [used, setUsed] = useState(open);
  const opener = useRef<Element | null>(null);
  usePreload();

  const setOpen = (next: boolean) => {
    if (next) {
      opener.current = document.activeElement;
      useSheets.getState().close();
      setUsed(true);
    }
    if (controlled === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };

  // Opened from outside (a controlled sheet).
  if (open && !used) setUsed(true);

  return (
    <DrawerContext.Provider value={{ open, setOpen, used, shouldScaleBackground, opener }}>{children}</DrawerContext.Provider>
  );
};

type ButtonProps = ComponentProps<"button"> & { asChild?: boolean };

/** Runs `then` unless the button's own onClick already handled the click. */
const pressed = (onClick: ButtonProps["onClick"], then: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
  onClick?.(event);
  if (!event.defaultPrevented) then();
};

/** The button that opens the sheet. Focus returns to it when the sheet closes. */
const DrawerTrigger = ({ asChild, onClick, ...props }: ButtonProps) => {
  const { open, setOpen } = useDrawer();
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : "button"}
      aria-haspopup="dialog"
      aria-expanded={open}
      data-state={open ? "open" : "closed"}
      onClick={pressed(onClick, () => setOpen(true))}
      {...props}
    />
  );
};

/** A button inside the sheet that closes it. */
const DrawerClose = ({ asChild, onClick, ...props }: ButtonProps) => {
  const { setOpen } = useDrawer();
  const Comp = asChild ? Slot : "button";
  return <Comp type={asChild ? undefined : "button"} onClick={pressed(onClick, () => setOpen(false))} {...props} />;
};

/**
 * A modal sheet's content: its title with a ✕ beside it, then the content.
 * Long lists may scroll; a sheet of controls must fit (UX.md rule 14). A select
 * inside it slides the sheet to its list instead of opening another sheet.
 */
const DrawerSheet = (props: { title: ReactNode; children: ReactNode } & Omit<ComponentProps<"div">, "title">) => {
  const { open, setOpen, used, shouldScaleBackground, opener } = useDrawer();
  // Nothing to load or mount until the sheet first opens.
  if (!used) return null;
  return (
    <Suspense fallback={null}>
      <LazySheet open={open} onOpenChange={setOpen} shouldScaleBackground={shouldScaleBackground} opener={opener} {...props} />
    </Suspense>
  );
};

export { Drawer, DrawerTrigger, DrawerClose, DrawerSheet };
