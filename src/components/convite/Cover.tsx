import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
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
      <img
        className="envelope-photo"
        src={cover.image}
        alt={`Capa do convite de ${cover.nameLeft} e ${cover.nameRight}`}
        width={1080}
        height={1920}
      />
      <div className="envelope-wash" />
      <svg className="envelope-lines" viewBox="0 0 1080 1920" aria-hidden="true">
        <path d="M 0 0 L 540 930 L 1080 0" />
      </svg>
      <div className="cover-heading">
        <span className="cover-eyebrow">{cover.eyebrow}</span>
        <h1>
          {cover.nameLeft} <span>&</span> {cover.nameRight}
        </h1>
        <div className="cover-date">{cover.dateLabel}</div>
      </div>
      <div className="seal-position">
        <Button
          variant="seal"
          size="invitation"
          aria-label="Abrir convite"
          onClick={open}
          disabled={opening}
          style={{ "--seal": cover.sealColor } as CSSProperties}
        >
          <span className="seal-inner">
            <span className="seal-flourish">❧</span>
            <span className="seal-initials">{cover.initials}</span>
            <span className="seal-flourish seal-flourish-bottom">❧</span>
          </span>
        </Button>
      </div>
      <div className="cover-footer">
        <span className="cover-hint">{cover.hint}</span>
        <span className="cover-dedication">{cover.dedication}</span>
        <div className="cover-ornament" aria-hidden="true">
          ✧
        </div>
      </div>
    </section>
  );
}
