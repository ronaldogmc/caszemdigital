import { LAST_PAGE_LINKS, type InvitationLinks, type InvitationPage } from "@/data/convite";

// Circles measured on the 576×1024 invitation art and scaled into the 1080×1920 page.
const ACTION_SPOTS = [
  { left: 243, top: 1536 },
  { left: 477, top: 1536 },
  { left: 710, top: 1536 },
] as const;

export function Page({
  page,
  number,
  mirrored = false,
  actions,
}: {
  page: InvitationPage;
  number: number;
  mirrored?: boolean;
  actions: InvitationLinks | null;
}) {
  return (
    <article
      className={`invitation-page ${mirrored ? "page-mirrored" : ""}`}
      aria-label={`Página ${number}`}
    >
      <img
        className="page-photo"
        src={page.image}
        alt={page.alt}
        width={1080}
        height={1920}
        loading={number === 1 ? "eager" : "lazy"}
        draggable={false}
      />
      {actions
        ? LAST_PAGE_LINKS.map((action, index) => {
            const href = actions[index] ?? "";
            const spot = ACTION_SPOTS[index];
            if (!spot) return null;
            const style = { left: spot.left, top: spot.top };
            if (href.length === 0) {
              return (
                <button
                  key={action.label}
                  type="button"
                  className="page-action"
                  style={style}
                  aria-label={action.label}
                />
              );
            }
            return (
              <a
                key={action.label}
                className="page-action"
                style={style}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={action.label}
                draggable={false}
              />
            );
          })
        : null}
    </article>
  );
}
