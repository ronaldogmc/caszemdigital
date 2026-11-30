import { createFileRoute, useRouter } from "@tanstack/react-router";
import { AdminLogin, InvitationAdmin } from "@/components/admin/InvitationAdmin";
import { adminStatus, getInvitation, listImages, logoutAdmin } from "@/lib/invitation.functions";

export const Route = createFileRoute("/admin")({
  loader: async () => {
    const status = await adminStatus();
    if (!status.authenticated) return { ...status, content: null, images: [] as string[] };
    const content = await getInvitation();
    const listed = await listImages();
    return { ...status, content, images: listed.ok ? listed.images : [] };
  },
  staleTime: 0,
  head: () => ({
    meta: [
      { title: "Painel do convite" },
      { name: "description", content: "Troque as imagens e edite as telas do convite." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const data = Route.useLoaderData();
  const router = useRouter();
  if (!data.authenticated || !data.content) {
    return <AdminLogin hint={data.passwordHint} onSuccess={() => router.invalidate()} />;
  }
  return (
    <InvitationAdmin
      initial={data.content}
      images={data.images}
      writable={data.writable}
      onLogout={async () => {
        await logoutAdmin();
        await router.invalidate();
      }}
    />
  );
}
