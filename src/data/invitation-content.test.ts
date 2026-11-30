import { describe, expect, it } from "vitest";
import { invitation } from "./convite";
import { parseInvitation } from "./invitation-content";

describe("parseInvitation", () => {
  it("aceita o convite atual", () => {
    expect(parseInvitation(invitation).ok).toBe(true);
  });

  it("recusa imagem fora da pasta do convite", () => {
    const copy = structuredClone(invitation);
    const page = copy.pages[0];
    if (!page) throw new Error("página ausente");
    page.image = "https://exemplo.com/foto.jpg";
    expect(parseInvitation(copy).ok).toBe(false);
  });

  it("recusa ficar sem páginas", () => {
    const copy = structuredClone(invitation);
    copy.pages = [];
    expect(parseInvitation(copy).ok).toBe(false);
  });

  it("recusa páginas repetidas", () => {
    const copy = structuredClone(invitation);
    const first = copy.pages[0];
    const second = copy.pages[1];
    if (!first || !second) throw new Error("páginas ausentes");
    second.id = first.id;
    expect(parseInvitation(copy).ok).toBe(false);
  });

  it("completa os links quando o convite antigo não tinha", () => {
    const { links: _links, ...rest } = invitation;
    const parsed = parseInvitation(rest);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.content.links).toEqual(["", "", ""]);
  });

  it("guarda um link https e recusa outro protocolo", () => {
    const copy = structuredClone(invitation);
    copy.links = ["https://exemplo.com/presenca", "", ""];
    const parsed = parseInvitation(copy);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.content.links[0]).toBe("https://exemplo.com/presenca");
    copy.links = ["javascript:alert(1)", "", ""];
    expect(parseInvitation(copy).ok).toBe(false);
  });
});
