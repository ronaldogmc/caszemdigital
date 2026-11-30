export interface CoverContent {
  image: string;
  initials: string;
  sealColor: string;
  hint: string;
  eyebrow: string;
  nameLeft: string;
  nameRight: string;
  dateLabel: string;
  dedication: string;
}

export interface InvitationPage {
  id: string;
  image: string;
  title: string;
  text: string;
  eyebrow: string;
  alt: string;
}

export interface InvitationContent {
  updatedAt: string;
  cover: CoverContent;
  pages: InvitationPage[];
}

export type ParseResult = { ok: true; content: InvitationContent } | { ok: false; error: string };

const IMAGE_PATH = /^\/imagens\/[A-Za-z0-9._-]+$/;
const PAGE_ID = /^[a-z0-9-]{4,40}$/;

type Field = { ok: true; value: string } | { ok: false; error: string };

function record(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index) ?? 0;
    if (code === 9 || code === 10) continue;
    if (code < 32) return true;
  }
  return false;
}

function text(value: unknown, label: string, max: number): Field {
  if (typeof value !== "string") return { ok: false, error: `${label} precisa ser texto.` };
  const normalized = value.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
  if (hasControlCharacter(normalized)) {
    return { ok: false, error: `${label} contém caracteres inválidos.` };
  }
  const trimmed = normalized.trim();
  if (trimmed.length === 0) return { ok: false, error: `Preencha ${label}.` };
  if (trimmed.length > max) {
    return { ok: false, error: `${label} pode ter no máximo ${max} caracteres.` };
  }
  return { ok: true, value: trimmed };
}

function imagePath(value: unknown, label: string): Field {
  if (typeof value !== "string" || !IMAGE_PATH.test(value)) {
    return { ok: false, error: `${label} precisa usar uma imagem da pasta do convite.` };
  }
  return { ok: true, value };
}

function sealColor(value: unknown): Field {
  if (typeof value !== "string") return { ok: false, error: "A cor do selo precisa ser texto." };
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 80 || /[;{}<>\\]/.test(trimmed)) {
    return { ok: false, error: "A cor do selo está inválida. Use oklch, rgb ou hexadecimal." };
  }
  return { ok: true, value: trimmed };
}

function timestamp(value: unknown): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) && value.length <= 40) {
    return value;
  }
  return "2026-11-30T12:00:00.000Z";
}

function parsePages(
  value: unknown,
): { ok: true; value: InvitationPage[] } | { ok: false; error: string } {
  if (!Array.isArray(value)) return { ok: false, error: "As páginas do convite estão inválidas." };
  if (value.length < 1 || value.length > 12) {
    return { ok: false, error: "O convite precisa ter entre 1 e 12 páginas." };
  }
  const seen = new Set<string>();
  const list: InvitationPage[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const entry = record(value[index]);
    const label = `página ${index + 1}`;
    if (!entry) return { ok: false, error: `A ${label} está inválida.` };
    const id = entry["id"];
    if (typeof id !== "string" || !PAGE_ID.test(id)) {
      return { ok: false, error: `A ${label} está sem identificação válida.` };
    }
    if (seen.has(id)) return { ok: false, error: "Há páginas repetidas no convite." };
    seen.add(id);
    const image = imagePath(entry["image"], `A imagem da ${label}`);
    if (!image.ok) return image;
    const title = text(entry["title"], `o título da ${label}`, 140);
    if (!title.ok) return title;
    const body = text(entry["text"], `o texto da ${label}`, 360);
    if (!body.ok) return body;
    const eyebrow = text(entry["eyebrow"], `o texto pequeno da ${label}`, 60);
    if (!eyebrow.ok) return eyebrow;
    const alt = text(entry["alt"], `a descrição da imagem da ${label}`, 160);
    if (!alt.ok) return alt;
    list.push({
      id,
      image: image.value,
      title: title.value,
      text: body.value,
      eyebrow: eyebrow.value,
      alt: alt.value,
    });
  }
  return { ok: true, value: list };
}

export function parseInvitation(value: unknown): ParseResult {
  const source = record(value);
  if (!source) return { ok: false, error: "O convite está inválido." };
  const coverSource = record(source["cover"]);
  if (!coverSource) return { ok: false, error: "A capa está inválida." };
  const image = imagePath(coverSource["image"], "A imagem da capa");
  if (!image.ok) return image;
  const initials = text(coverSource["initials"], "as iniciais do selo", 16);
  if (!initials.ok) return initials;
  const color = sealColor(coverSource["sealColor"]);
  if (!color.ok) return color;
  const hint = text(coverSource["hint"], "a dica da capa", 80);
  if (!hint.ok) return hint;
  const eyebrow = text(coverSource["eyebrow"], "o texto pequeno da capa", 60);
  if (!eyebrow.ok) return eyebrow;
  const nameLeft = text(coverSource["nameLeft"], "o primeiro nome", 32);
  if (!nameLeft.ok) return nameLeft;
  const nameRight = text(coverSource["nameRight"], "o segundo nome", 32);
  if (!nameRight.ok) return nameRight;
  const dateLabel = text(coverSource["dateLabel"], "a data da capa", 40);
  if (!dateLabel.ok) return dateLabel;
  const dedication = text(coverSource["dedication"], "a dedicatória", 80);
  if (!dedication.ok) return dedication;
  const pages = parsePages(source["pages"]);
  if (!pages.ok) return pages;
  return {
    ok: true,
    content: {
      updatedAt: timestamp(source["updatedAt"]),
      cover: {
        image: image.value,
        initials: initials.value,
        sealColor: color.value,
        hint: hint.value,
        eyebrow: eyebrow.value,
        nameLeft: nameLeft.value,
        nameRight: nameRight.value,
        dateLabel: dateLabel.value,
        dedication: dedication.value,
      },
      pages: pages.value,
    },
  };
}
