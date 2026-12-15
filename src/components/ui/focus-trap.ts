import { useEffect, type RefObject } from "react";

// Focus handling for our own modal layers (the tour's bubble, the race results), the way the WAI-ARIA
// APG's modal dialog pattern asks: Tab and Shift+Tab cycle inside, and when the layer goes away focus
// goes back to what opened it. Radix (popovers) and vaul (sheets) do the same for theirs.

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The elements inside `root` that Tab can reach, in order. */
export const tabbables = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0 && !el.closest("[inert]"),
  );

/** Whether `el` can take focus back: still on the page and shown. */
export const canFocus = (el: Element | null): el is HTMLElement =>
  el instanceof HTMLElement && el.isConnected && el.getClientRects().length > 0 && !el.closest("[inert]");

/**
 * Keeps Tab inside `ref` while it's mounted (and `active`), and on unmount gives focus back to the
 * element that had it when the layer opened, or to `fallback()` if that one is gone.
 */
export const useFocusTrap = (
  ref: RefObject<HTMLElement | null>,
  { active = true, fallback }: { active?: boolean; fallback?: () => HTMLElement | null | undefined } = {},
) => {
  useEffect(() => {
    if (!active) return;
    const opener = document.activeElement;
    const layer = ref.current;
    const onKey = (event: KeyboardEvent) => {
      const root = ref.current;
      if (event.key !== "Tab" || !root) return;
      const items = tabbables(root);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = root.contains(document.activeElement);
      if (!inside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      // Only when focus was in the layer (or nowhere): a click elsewhere already put it where it belongs.
      const current = document.activeElement;
      const lost = !current || current === document.body || !current.isConnected || layer?.contains(current);
      if (!lost) return;
      const target = canFocus(opener) && !layer?.contains(opener) ? opener : fallback?.();
      if (canFocus(target ?? null)) target!.focus({ preventScroll: true });
    };
  }, [ref, active, fallback]);
};
