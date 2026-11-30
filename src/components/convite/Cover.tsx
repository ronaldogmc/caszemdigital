import { useState } from "react";
import type { CoverContent } from "@/data/convite";

export function Cover({
  cover,
  onOpen,
  reducedMotion,
}: {
  cover: CoverContent;
  onOpen: () => void;
  reducedMotion: boolean;
}) {
  const [opening, setOpening] = useState(false);
  function open() {
    if (opening) return;
    setOpening(true);
    window.setTimeout(onOpen, reducedMotion ? 0 : 1400);
  }
  return (
    <section
      className={`envelope ${opening ? "envelope-opening" : ""}`}
      aria-label="Capa do convite"
    >
      <button
        type="button"
        className="envelope-hit"
        aria-label="Abrir convite"
        onClick={open}
        disabled={opening}
      >
        <img
          className="envelope-photo"
          src={cover.image}
          alt={`Capa do convite de ${cover.nameLeft} e ${cover.nameRight}`}
          width={1080}
          height={1920}
        />
      </button>
    </section>
  );
}
