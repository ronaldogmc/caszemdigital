import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LAST_PAGE_LINKS, type InvitationContent, type InvitationLinks, type InvitationPage } from "@/data/convite";
import { loginAdmin, saveInvitation, uploadImage } from "@/lib/invitation.functions";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function AdminLogin({
  hint,
  onSuccess,
}: {
  hint: string | null;
  onSuccess: () => void | Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await loginAdmin({ data: { password } });
    if (!result.ok) {
      setPending(false);
      setError(result.error);
      return;
    }
    await onSuccess();
    setPending(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[oklch(0.97_0.01_95)] px-4">
      <form
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-sm space-y-4 rounded-xl border bg-white p-6 shadow-sm"
      >
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Convite</p>
          <h1 className="font-display text-4xl font-normal">Painel das telas</h1>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin-password">Senha</Label>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {hint ? (
            <p className="text-sm text-muted-foreground">
              Senha neste computador: <span className="font-medium text-foreground">{hint}</span>
            </p>
          ) : null}
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending || password.length === 0} className="w-full">
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </main>
  );
}

export function InvitationAdmin({
  initial,
  images: initialImages,
  writable,
  onLogout,
}: {
  initial: InvitationContent;
  images: string[];
  writable: boolean;
  onLogout: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(initial);
  const [images, setImages] = useState(initialImages);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<{ kind: "cover" } | { kind: "page"; id: string } | null>(null);
  const busy = useRef(false);
  const locked = saving || !writable;

  async function persist(next: InvitationContent, success = "Convite salvo."): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await saveInvitation({ data: next });
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      setDraft(result.content);
      setDirty(false);
      setMessage(success);
      return true;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function chooseImage(apply: (current: InvitationContent) => InvitationContent) {
    if (locked || busy.current) return;
    const next = apply(draft);
    const saved = await persist(next, "Imagem da tela atualizada.");
    if (!saved) {
      setDraft(next);
      setDirty(true);
    }
  }

  function openPicker(target: { kind: "cover" } | { kind: "page"; id: string }) {
    if (locked) return;
    targetRef.current = target;
    fileRef.current?.click();
  }

  async function onFile(file: File) {
    const target = targetRef.current;
    if (!target || locked || busy.current) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("A imagem pode ter no máximo 5 MB.");
      return;
    }
    busy.current = true;
    setSaving(true);
    setError(null);
    let next: InvitationContent | null = null;
    try {
      const base64 = await fileToBase64(file);
      const uploaded = await uploadImage({ data: { base64 } });
      if (!uploaded.ok) {
        setError(uploaded.error);
        return;
      }
      setImages((current) =>
        current.includes(uploaded.url) ? current : [...current, uploaded.url],
      );
      next =
        target.kind === "cover"
          ? { ...draft, cover: { ...draft.cover, image: uploaded.url } }
          : {
              ...draft,
              pages: draft.pages.map((page) =>
                page.id === target.id ? { ...page, image: uploaded.url } : page,
              ),
            };
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível enviar a imagem.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
    if (next) {
      const saved = await persist(next, "Imagem da tela atualizada.");
      if (!saved) {
        setDraft(next);
        setDirty(true);
      }
    }
  }

  async function addPage() {
    if (locked || draft.pages.length >= 12) return;
    const image = draft.pages.at(-1)?.image ?? draft.cover.image;
    const page: InvitationPage = {
      id: crypto.randomUUID(),
      image,
      eyebrow: "MARCELA & LEONARDO",
      title: "Nova página",
      text: "Escreva o texto desta página.",
      alt: "Foto da página",
    };
    await persist({ ...draft, pages: [...draft.pages, page] });
  }

  async function removePage(id: string) {
    if (locked || draft.pages.length <= 1) return;
    if (!window.confirm("Remover esta página do convite?")) return;
    await persist({ ...draft, pages: draft.pages.filter((page) => page.id !== id) });
  }

  async function movePage(index: number, direction: -1 | 1) {
    if (locked) return;
    const target = index + direction;
    const current = draft.pages[index];
    const other = draft.pages[target];
    if (!current || !other) return;
    const pages = draft.pages.slice();
    pages[index] = other;
    pages[target] = current;
    await persist({ ...draft, pages });
  }

  return (
    <div className="min-h-screen bg-[oklch(0.97_0.01_95)] text-foreground">
      <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Convite</p>
            <h1 className="font-display text-4xl font-normal">Painel das telas</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a href="/" target="_blank" rel="noreferrer">
                Ver convite
              </a>
            </Button>
            <Button type="button" disabled={locked || !dirty} onClick={() => void persist(draft)}>
              {saving ? "Salvando…" : "Salvar"}
            </Button>
            <Button type="button" variant="outline" onClick={() => void onLogout()}>
              Sair
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
        <p className="rounded-md bg-white px-4 py-3 text-sm">
          Salvar grava as imagens e os links neste projeto. Publique em seguida para os convidados
          verem a versão nova.
        </p>
        {!writable ? (
          <p
            className="rounded-md border border-destructive/40 bg-white px-4 py-3 text-sm"
            role="alert"
          >
            Este ambiente não grava arquivos. Abra o painel com npm run dev, salve as telas e
            publique o projeto.
          </p>
        ) : null}
        <p className="sr-only" role="status">
          {message ?? error ?? ""}
        </p>
        {message ? <p className="text-sm">{message}</p> : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void onFile(file);
          }}
        />

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-medium">Capa</h2>
          <ImagePicker
            images={images}
            value={draft.cover.image}
            disabled={locked}
            onUpload={() => openPicker({ kind: "cover" })}
            onPick={(url) =>
              void chooseImage((current) => ({
                ...current,
                cover: { ...current.cover, image: url },
              }))
            }
          />
        </section>

        {draft.pages.map((page, index) => (
          <section key={page.id} className="rounded-xl border bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-medium">Página {index + 1}</h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={locked || index === 0}
                  onClick={() => void movePage(index, -1)}
                >
                  Subir
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={locked || index === draft.pages.length - 1}
                  onClick={() => void movePage(index, 1)}
                >
                  Descer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={locked || draft.pages.length <= 1}
                  onClick={() => void removePage(page.id)}
                >
                  Remover
                </Button>
              </div>
            </div>
            <ImagePicker
              images={images}
              value={page.image}
              disabled={locked}
              onUpload={() => openPicker({ kind: "page", id: page.id })}
              onPick={(url) =>
                void chooseImage((current) => ({
                  ...current,
                  pages: current.pages.map((item) =>
                    item.id === page.id ? { ...item, image: url } : item,
                  ),
                }))
              }
            />
          </section>
        ))}

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium">Links da última página</h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            Os três círculos da última página abrem estes endereços. Deixe em branco para o círculo
            não abrir nada.
          </p>
          <div className="grid gap-4">
            {LAST_PAGE_LINKS.map((action, index) => {
              const slot = index as 0 | 1 | 2;
              const fieldId = `link-${slot + 1}`;
              return (
                <div key={action.label} className="space-y-2">
                  <Label htmlFor={fieldId}>
                    Link {slot + 1} — {action.label}
                  </Label>
                  <Input
                    id={fieldId}
                    type="text"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="https://"
                    disabled={locked}
                    value={draft.links[slot] ?? ""}
                    onChange={(event) => {
                      const links: InvitationLinks = [
                        draft.links[0] ?? "",
                        draft.links[1] ?? "",
                        draft.links[2] ?? "",
                      ];
                      links[slot] = event.target.value;
                      setDraft({ ...draft, links });
                      setDirty(true);
                      setMessage(null);
                    }}
                  />
                </div>
              );
            })}
          </div>
        </section>

        <Button
          type="button"
          variant="outline"
          disabled={locked || draft.pages.length >= 12}
          onClick={() => void addPage()}
        >
          Nova página
        </Button>
      </main>
    </div>
  );
}

function ImagePicker({
  images,
  value,
  disabled,
  onPick,
  onUpload,
}: {
  images: string[];
  value: string;
  disabled: boolean;
  onPick: (url: string) => void;
  onUpload: () => void;
}) {
  return (
    <div className="space-y-3">
      <img src={value} alt="" className="aspect-[9/16] w-40 rounded-md object-cover" />
      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onUpload}>
        Enviar imagem
      </Button>
      <div className="flex flex-wrap gap-2">
        {images.map((url) => (
          <button
            key={url}
            type="button"
            disabled={disabled}
            aria-label={`Usar ${url.split("/").pop() ?? "imagem"}`}
            aria-pressed={url === value}
            className={`h-16 w-11 overflow-hidden rounded border ${url === value ? "ring-2 ring-primary" : ""}`}
            onClick={() => {
              if (url !== value) onPick(url);
            }}
          >
            <img src={url} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Não foi possível ler a imagem."));
        return;
      }
      const comma = reader.result.indexOf(",");
      resolve(comma >= 0 ? reader.result.slice(comma + 1) : reader.result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });
}
