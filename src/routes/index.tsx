import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Cover } from "@/components/convite/Cover";
import { PageCurl } from "@/components/convite/PageCurl";
import { fitScale } from "@/components/convite/geometry";
import { socialCover } from "@/data/convite";
import { getInvitation } from "@/lib/invitation.functions";

export const Route = createFileRoute("/")({
  loader: () => getInvitation(),
  staleTime: 0,
  head: ({ loaderData }) => {
    const left = loaderData?.cover.nameLeft ?? "Jheniffer";
    const right = loaderData?.cover.nameRight ?? "Abimael";
    return {
      meta: [
        { title: `${left} & ${right} — Convite` },
        {
          name: "description",
          content: `Abra o convite de ${left} e ${right}.`,
        },
        {
          property: "og:title",
          content: `${left} & ${right} — Convite`,
        },
        {
          property: "og:description",
          content: `Clique no envelope para abrir o convite de ${left} e ${right}.`,
        },
        { property: "og:type", content: "website" },
        { property: "og:image", content: socialCover },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: socialCover },
      ],
    };
  },
  component: Index,
});

function Index() {
  const invitation = Route.useLoaderData();
  const [opened, setOpened] = useState(false);
  const [scale, setScale] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReducedMotion(media.matches);
    const resize = () => setScale(fitScale(window.innerWidth, window.innerHeight));
    resize();
    motion();
    window.addEventListener("resize", resize);
    media.addEventListener("change", motion);
    return () => {
      window.removeEventListener("resize", resize);
      media.removeEventListener("change", motion);
    };
  }, []);
  return (
    <main className="invitation-viewport">
      <div
        className="invitation-stage"
        style={scale === null ? undefined : { transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        <PageCurl
          enabled={opened}
          reducedMotion={reducedMotion}
          pages={invitation.pages}
          links={invitation.links}
        />
        {!opened && (
          <Cover
            cover={invitation.cover}
            onOpen={() => setOpened(true)}
            reducedMotion={reducedMotion}
          />
        )}
      </div>
    </main>
  );
}
