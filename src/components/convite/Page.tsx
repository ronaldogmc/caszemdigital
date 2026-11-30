import type { InvitationPage } from "@/data/convite";

export function Page({
  page,
  number,
  initials,
  mirrored = false,
}: {
  page: InvitationPage;
  number: number;
  initials: string;
  mirrored?: boolean;
}) {
  return (
    <article
      className={`invitation-page ${mirrored ? "page-mirrored" : ""}`}
      aria-label={`Página ${number}: ${page.title.replaceAll("\n", " ")}`}
    >
      <div className="page-copy">
        <div className="page-eyebrow">{page.eyebrow}</div>
        <h2>{page.title}</h2>
        <div className="page-divider" aria-hidden="true">
          <span />✧<span />
        </div>
        <p>{page.text}</p>
      </div>
      <img
        className="page-photo"
        src={page.image}
        alt={page.alt}
        width={1080}
        height={1440}
        loading={number === 1 ? "eager" : "lazy"}
        draggable={false}
      />
      <div className="page-bottom-shade" />
      <Signature initials={initials} />
    </article>
  );
}

function Signature({ initials }: { initials: string }) {
  const [left, right, ...rest] = initials.split("&");
  if (left !== undefined && right !== undefined && rest.length === 0) {
    return (
      <span className="page-signature">
        {left.trim()} <span>&</span> {right.trim()}
      </span>
    );
  }
  return <span className="page-signature">{initials}</span>;
}
