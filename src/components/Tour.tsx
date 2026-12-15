import { lazy, Suspense } from "react";
import { useStore } from "@/store";

// The dialog and each module's steps load when the tour first opens, so they're not in a page's first load.
const ModuleTour = lazy(() => import("./TourDialog"));

/** A short guided tour: dims the page, lights up one control at a time and explains it. */
export const Tour = () => {
  const isOpen = useStore((s) => s.isTourOpen);
  const module = useStore((s) => s.module);
  // Keyed by module, so going Back to the other module mid-tour starts its own tour from the top.
  return isOpen ? (
    <Suspense fallback={null}>
      <ModuleTour key={module} module={module} />
    </Suspense>
  ) : null;
};
