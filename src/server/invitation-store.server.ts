import {
  access,
  constants,
  copyFile,
  readdir,
  readFile,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { invitation } from "../data/convite";
import { parseInvitation, type InvitationContent } from "../data/invitation-content";

const root = process.cwd();
const dataPath = path.join(root, "src", "data", "invitation.json");
const temporaryPath = path.join(root, "src", "data", "invitation.json.tmp");
const imageDir = path.join(root, "public", "imagens");

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function persistenceError(error: unknown): Error {
  console.error(error);
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "";
  const message = error instanceof Error ? error.message : "";
  if (
    code === "EROFS" ||
    code === "EPERM" ||
    code === "ENOTSUP" ||
    code === "ERR_METHOD_NOT_IMPLEMENTED" ||
    /not implemented/i.test(message)
  ) {
    return new Error(
      "Este ambiente não grava arquivos. Abra o painel com npm run dev, salve as telas e publique o projeto.",
    );
  }
  return new Error("Não foi possível salvar o convite.");
}

export async function canPersist(): Promise<boolean> {
  try {
    await access(dataPath, constants.W_OK);
    await access(imageDir, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export async function readInvitation(): Promise<InvitationContent> {
  try {
    const raw = await readFile(dataPath, "utf8");
    const parsed = parseInvitation(JSON.parse(raw) as unknown);
    return parsed.ok ? parsed.content : invitation;
  } catch {
    return invitation;
  }
}

async function removeUnusedUploads(content: InvitationContent): Promise<void> {
  const used = new Set([content.cover.image, ...content.pages.map((page) => page.image)]);
  const files = await readdir(imageDir);
  await Promise.all(
    files.map(async (file) => {
      if (!file.startsWith("upload-") || !/^[A-Za-z0-9._-]+$/.test(file)) return;
      const url = `/imagens/${file}`;
      if (used.has(url)) return;
      try {
        await unlink(path.join(imageDir, file));
      } catch (error) {
        console.error(error);
      }
    }),
  );
}

export function writeInvitation(content: InvitationContent): Promise<InvitationContent> {
  return enqueue(async () => {
    const next: InvitationContent = { ...content, updatedAt: new Date().toISOString() };
    const parsed = parseInvitation(next);
    if (!parsed.ok) throw new Error(parsed.error);
    try {
      await writeFile(temporaryPath, `${JSON.stringify(parsed.content, null, 2)}\n`, "utf8");
      await copyFile(temporaryPath, dataPath);
      await unlink(temporaryPath).catch(() => undefined);
      try {
        await removeUnusedUploads(parsed.content);
      } catch (error) {
        console.error(error);
      }
      return parsed.content;
    } catch (error) {
      await unlink(temporaryPath).catch(() => undefined);
      throw persistenceError(error);
    }
  });
}

function sniff(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  const starts = (signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (starts([0xff, 0xd8, 0xff])) return "jpg";
  if (starts([0x89, 0x50, 0x4e, 0x47])) return "png";
  if (
    bytes.length >= 12 &&
    starts([0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export async function saveImage(bytes: Uint8Array): Promise<string> {
  if (bytes.byteLength > 5 * 1024 * 1024) throw new Error("A imagem pode ter no máximo 5 MB.");
  const kind = sniff(bytes);
  if (!kind) throw new Error("Envie uma imagem JPG, PNG ou WebP.");
  const name = `upload-${crypto.randomUUID()}.${kind}`;
  try {
    await writeFile(path.join(imageDir, name), bytes);
    return `/imagens/${name}`;
  } catch (error) {
    throw persistenceError(error);
  }
}

export async function listImagePaths(): Promise<string[]> {
  try {
    const files = await readdir(imageDir);
    return files
      .filter((file) => /^[A-Za-z0-9._-]+$/.test(file) && /\.(jpe?g|png|webp)$/i.test(file))
      .sort((left, right) => left.localeCompare(right, "pt-BR"))
      .map((file) => `/imagens/${file}`);
  } catch {
    return [...new Set([invitation.cover.image, ...invitation.pages.map((page) => page.image)])];
  }
}
