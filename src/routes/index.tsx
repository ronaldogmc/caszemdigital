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
  head: () => ({
    meta: [
      { title: "Marcela & Leonardo — Convite de casamento" },
      {
        name: "description",
        content:
          "Um novo capítulo. O mesmo amor. Abra o convite de casamento de Marcela e Leonardo — 08 de dezembro.",
      },
      { property: "og:title", content: "Marcela & Leonardo — Nosso casamento" },
      {
        property: "og:description",
        content:
          "Você está recebendo um convite especial. Celebre a nossa união em 08 de dezembro.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: socialCover },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: socialCover },
    ],
  }),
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
          initials={invitation.cover.initials}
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
