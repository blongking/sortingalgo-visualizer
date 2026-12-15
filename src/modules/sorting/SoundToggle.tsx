import { SpeakerLoudIcon, SpeakerOffIcon } from "@radix-ui/react-icons";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { localized } from "@/i18n";
import { restoreSoundPreference, useSoundPreference } from "./soundPreference";
import { track } from "@/analytics";

const text = localized({
  en: { on: "Sound on: turn it off", off: "Turn sound on" },
  es: { on: "Sonido activado: desactivarlo", off: "Activar el sonido" },
});

/** Show's sound, off until tapped. It takes guess mode's place in the top bar, as Show has no guess mode. */
export const SoundToggle = () => {
  const { on, toggle } = useSoundPreference();
  useEffect(restoreSoundPreference, []);
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => {
        track("sound_toggle", { on: !on });
        toggle();
      }}
      aria-pressed={on}
      aria-label={on ? text.on : text.off}
      title={on ? text.on : text.off}
    >
      {on ? <SpeakerLoudIcon /> : <SpeakerOffIcon />}
    </Button>
  );
};
