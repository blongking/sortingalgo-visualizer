import { CheckIcon, Link2Icon } from "@radix-ui/react-icons";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { localized } from "@/i18n";
import { routeFor, searchFor } from "@/navigation";
import { href } from "@/routes";
import { useStore } from "@/store";

const text = localized({
  en: {
    copied: "Link copied",
    failed: "Copy from the address bar",
    copy: "Copy link",
    hint: "Copy a link to this exact array and settings",
  },
  es: {
    copied: "Enlace copiado",
    failed: "Cópialo de la barra de direcciones",
    copy: "Copiar enlace",
    hint: "Copia un enlace a este arreglo y estos ajustes exactos",
  },
});

type Status = "idle" | "copied" | "failed";

/** Copies the current URL, which always holds the settings and the array's seed. */
export const ShareButton = ({
  iconOnly = false,
  labelClassName,
}: {
  iconOnly?: boolean;
  /** Lets a layout hide the text at some widths (it stays the accessible name). */
  labelClassName?: string;
}) => {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  const copy = async () => {
    try {
      // Built from the state, not the address bar: a clean URL doesn't carry the seed, and the link should open
      // this exact run. The address bar gets it too, so "copy from the address bar" works if the clipboard fails.
      const state = useStore.getState();
      const path = href(routeFor(state)) + searchFor(state);
      window.history.replaceState(null, "", path);
      await navigator.clipboard.writeText(window.location.origin + path);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  const label =
    status === "copied" ? text.copied : status === "failed" ? text.failed : text.copy;

  return (
    <Button
      variant="ghost"
      size={iconOnly ? "icon" : "sm"}
      onClick={copy}
      aria-label={iconOnly || labelClassName ? label : undefined}
      title={text.hint}
    >
      {status === "copied" ? <CheckIcon className="text-primary" /> : <Link2Icon />}
      {!iconOnly && (
        <span aria-live="polite" className={labelClassName}>
          {label}
        </span>
      )}
    </Button>
  );
};
