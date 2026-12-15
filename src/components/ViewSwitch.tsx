import { useShallow } from "zustand/react/shallow";
import { useStore } from "@/store";
import { useModuleUI } from "@/modules";
import { SegmentedControl } from "./ui/segmented";
import { localized } from "@/i18n";

const text = localized({
  // Phones fit three views in the room two had: Visualize goes by a shorter name there.
  en: { view: "View", visualize: "Visualize", visualizeShort: "Steps", race: "Race", show: "Show" },
  es: { view: "Vista", visualize: "Solo", visualizeShort: "Solo", race: "Carrera", show: "Show" },
});

/** Show is single view with the module's own flag on (ModuleUI.show). */
type Choice = "single" | "race" | "show";

export const ViewSwitch = ({ className, short = false }: { className?: string; short?: boolean }) => {
  const { show } = useModuleUI();
  const { view, isShow, setView } = useStore(
    useShallow((s) => ({ view: s.view, isShow: show?.isOn(s) ?? false, setView: s.setView })),
  );
  const value: Choice = isShow ? "show" : view;
  const choose = (next: Choice) => {
    if (next === value) return;
    show?.set(next === "show");
    const nextView = next === "race" ? "race" : "single";
    if (nextView !== view) setView(nextView);
  };
  return (
    <div data-tour="race" className={className}>
      <SegmentedControl<Choice>
        label={text.view}
        options={[
          { value: "single", label: short && show ? text.visualizeShort : text.visualize },
          { value: "race", label: text.race },
          ...(show ? [{ value: "show" as const, label: text.show }] : []),
        ]}
        value={value}
        onChange={choose}
        compact
      />
    </div>
  );
};
