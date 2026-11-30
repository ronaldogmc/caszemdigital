import { createServerFn } from "@tanstack/react-start";
import {
  deleteCookie,
  getCookie,
  getRequestHeader,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server";
import { parseInvitation, type InvitationContent } from "../data/invitation-content";

const COOKIE = "convite_admin";
const WEEK = 60 * 60 * 24 * 7;

let failures = 0;
let lockedUntil = 0;

type SaveResult = { ok: true; content: InvitationContent } | { ok: false; error: string };
type UploadResult = { ok: true; url: string } | { ok: false; error: string };

function passwordConfig(): { password: string; hint: string | null } | null {
  const configured = process.env["ADMIN_PASSWORD"];
  if (typeof configured === "string" && configured.length >= 4) {
    return { password: configured, hint: null };
  }
  if (process.env["NODE_ENV"] === "production") return null;
  return { password: "convite", hint: "convite" };
}

function requestHost(): string {
  return getRequestHeader("host") ?? "";
}

function isLocalHost(host: string): boolean {
  return host.startsWith("localhost") || host.startsWith("127.0.0.1") || host.startsWith("[::1]");
}

function cookieOptions(host: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: !isLocalHost(host) && process.env["NODE_ENV"] === "production",
    path: "/",
    maxAge: WEEK,
  };
}

async function tokenFor(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`caszem-invitation-admin:v1:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function same(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= (left.charCodeAt(index) ?? 0) ^ (right.charCodeAt(index) ?? 0);
  }
  return diff === 0;
}

async function isAdmin(): Promise<boolean> {
  const config = passwordConfig();
  if (!config) return false;
  const cookie = getCookie(COOKIE);
  if (!cookie) return false;
  return same(cookie, await tokenFor(config.password));
}

async function store() {
  return import("../server/invitation-store.server");
}

function decodeBase64(value: string): Uint8Array {
  try {
    const normalized = value.includes(",") ? value.slice(value.indexOf(",") + 1) : value;
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    throw new Error("Não foi possível ler a imagem.");
  }
}

export const getInvitation = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { readInvitation } = await store();
  return readInvitation();
});

export const adminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { canPersist } = await store();
  const config = passwordConfig();
  const host = requestHost();
  return {
    authenticated: await isAdmin(),
    writable: await canPersist(),
    passwordHint: isLocalHost(host) ? (config?.hint ?? null) : null,
  };
});

export const loginAdmin = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const source = record(input);
    const password = source?.["password"];
    if (typeof password !== "string" || password.length < 1 || password.length > 200) {
      throw new Error("Informe a senha.");
    }
    return { password };
  })
  .handler(async ({ data }) => {
    if (Date.now() < lockedUntil) {
      return { ok: false as const, error: "Muitas tentativas. Espere um minuto e tente de novo." };
    }
    const config = passwordConfig();
    if (!config) {
      return {
        ok: false as const,
        error: "Defina ADMIN_PASSWORD no ambiente publicado para entrar no painel.",
      };
    }
    const expected = await tokenFor(config.password);
    if (!same(expected, await tokenFor(data.password))) {
      failures += 1;
      if (failures >= 8) {
        lockedUntil = Date.now() + 60_000;
        failures = 0;
      }
      return { ok: false as const, error: "Senha incorreta." };
    }
    failures = 0;
    setCookie(COOKIE, expected, cookieOptions(requestHost()));
    return { ok: true as const };
  });

export const logoutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const options = cookieOptions(requestHost());
  deleteCookie(COOKIE, { path: options.path, secure: options.secure, sameSite: options.sameSite });
  return { ok: true as const };
});

export const listImages = createServerFn({ method: "GET" }).handler(async () => {
  if (!(await isAdmin())) return { ok: false as const, error: "Sessão expirada. Entre de novo." };
  const { listImagePaths } = await store();
  return { ok: true as const, images: await listImagePaths() };
});

export const saveInvitation = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }): Promise<SaveResult> => {
    if (!(await isAdmin())) return { ok: false, error: "Sessão expirada. Entre de novo." };
    const parsed = parseInvitation(data);
    if (!parsed.ok) return parsed;
    try {
      const { writeInvitation } = await store();
      return { ok: true, content: await writeInvitation(parsed.content) };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Não foi possível salvar o convite.",
      };
    }
  });

export const uploadImage = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const source = record(input);
    const base64 = source?.["base64"];
    if (typeof base64 !== "string" || base64.length < 16 || base64.length > 7_000_000) {
      throw new Error("A imagem pode ter no máximo 5 MB.");
    }
    return { base64 };
  })
  .handler(async ({ data }): Promise<UploadResult> => {
    if (!(await isAdmin())) return { ok: false, error: "Sessão expirada. Entre de novo." };
    try {
      const { saveImage } = await store();
      return { ok: true, url: await saveImage(decodeBase64(data.base64)) };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Não foi possível enviar a imagem.",
      };
    }
  });

function record(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
