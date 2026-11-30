import raw from "./invitation.json";
import { parseInvitation } from "./invitation-content";

const parsed = parseInvitation(raw);
if (!parsed.ok) throw new Error(parsed.error);

// O painel em /admin grava este conteúdo em invitation.json.
export const invitation = parsed.content;
export const cover = invitation.cover;
export const pages = invitation.pages;

export type {
  CoverContent,
  InvitationContent,
  InvitationLinks,
  InvitationPage,
} from "./invitation-content";
export { LAST_PAGE_LINKS } from "./invitation-content";

export const socialCover =
  "https://id-preview--f21254db-20ba-4cfe-92f9-5f9a1cf1e78c.lovable.app/imagens/capa.jpg";
