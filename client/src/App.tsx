import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fileToBase64 } from "@hatch/space-sdk/client";
import {
  ArrowUpDown,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Crop,
  GripVertical,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { PHOTOS } from "./lib/photos";

const FIELDS = actionFields<typeof Actions>();

type ListData = ApiResponse<typeof api, "listCharacters">;
type Character = ListData["characters"][number];
type Tag = ListData["tags"][number];
type TagColor = Tag["color"];
type Photo = { dataBase64: string; mimeType: string };
type Filter = { kind: "all" } | { kind: "untagged" } | { kind: "tag"; id: number };
type NewTag = { name: string; color: TagColor };

const TAG_COLORS: { key: TagColor; label: string; bg: string; fg: string }[] = [
  { key: "oranye", label: "Oranye", bg: "#c2410c", fg: "#ffffff" },
  { key: "merah", label: "Merah", bg: "#b91c1c", fg: "#ffffff" },
  { key: "pink", label: "Pink", bg: "#be185d", fg: "#ffffff" },
  { key: "ungu", label: "Ungu", bg: "#6d28d9", fg: "#ffffff" },
  { key: "biru", label: "Biru", bg: "#1d4ed8", fg: "#ffffff" },
  { key: "teal", label: "Teal", bg: "#0f766e", fg: "#ffffff" },
  { key: "hijau", label: "Hijau", bg: "#15803d", fg: "#ffffff" },
  { key: "kuning", label: "Kuning", bg: "#eab308", fg: "#1a1200" },
  { key: "abu", label: "Abu-abu", bg: "#475569", fg: "#ffffff" },
];

function colorOf(key: TagColor) {
  return TAG_COLORS.find((c) => c.key === key) ?? TAG_COLORS[0]!;
}

const fmt = (n: number | null | undefined) =>
  n == null ? "—" : n.toLocaleString("id-ID");

function parseNum(v: string): number | null {
  const digits = v.replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

function sisa(c: { target: number | null; score: number | null }): string | null {
  if (c.target == null || c.score == null) return null;
  return c.score >= c.target ? "Target tercapai" : `Sisa ${fmt(c.target - c.score)} lagi`;
}

/**
 * Urutkan ulang hanya kartu yang tampil: posisi kartu tersembunyi di daftar
 * penuh tetap, slot-slot kartu tampil diisi mengikuti urutan baru.
 */
function reorderVisible(chars: Character[], orderedIds: number[]): Character[] {
  const byId = new Map(chars.map((c) => [c.id, c]));
  const queue = orderedIds
    .map((id) => byId.get(id))
    .filter((c): c is Character => c != null);
  const visibleSet = new Set(orderedIds);
  let i = 0;
  return chars.map((c) => {
    if (!visibleSet.has(c.id)) return c;
    const next = queue[i];
    i += 1;
    return next ?? c;
  });
}

/** Foto yang tampil: unggahan custom, atau foto bawaan screenshot bila tidak disembunyikan. */
function displayPhoto(c: Character): string | null {
  if (c.photoUrl) return c.photoUrl;
  if (!c.photoHidden && c.hasDefaultPhoto) return PHOTOS[c.id] ?? null;
  return null;
}

export function App() {
  const queryClient = useQueryClient();
  const data = useQuery({ queryKey: ["characters"], queryFn: () => api.listCharacters({}) });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [sorting, setSorting] = useState(false);
  const [managingTags, setManagingTags] = useState(false);
  const [photoEditingId, setPhotoEditingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ msg: string; kind: "success" | "error"; id: number } | null>(null);
  const showNotice = (msg: string, kind: "success" | "error" = "success") =>
    setNotice({ msg, kind, id: Date.now() });
  const panelRef = useRef<HTMLDivElement>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [dragOrder, setDragOrder] = useState<number[] | null>(null);
  const dragRef = useRef<{ id: number; original: number[]; order: number[] } | null>(null);
  const cardRefs = useRef(new Map<number, HTMLElement>());

  const chars = useMemo(() => data.data?.characters ?? [], [data.data]);
  const tags = useMemo(() => data.data?.tags ?? [], [data.data]);
  const tagsById = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const untaggedCount = chars.filter((c) => c.tagIds.length === 0).length;

  // Tag filter yang sudah dihapus dianggap reset ke "Semua".
  const effectiveFilter: Filter =
    filter.kind === "tag" && !tagsById.has(filter.id) ? { kind: "all" } : filter;
  const filterActive = effectiveFilter.kind !== "all" || search.trim() !== "";

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = chars.filter((c) => {
      if (effectiveFilter.kind === "untagged" && c.tagIds.length > 0) return false;
      if (effectiveFilter.kind === "tag" && !c.tagIds.includes(effectiveFilter.id))
        return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!dragOrder) return filtered;
    const byId = new Map(filtered.map((c) => [c.id, c]));
    const ordered = dragOrder
      .map((id) => byId.get(id))
      .filter((c): c is Character => c != null);
    return ordered.length === filtered.length ? ordered : filtered;
  }, [chars, search, effectiveFilter, dragOrder]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["characters"] });

  const setPieces = useMutation({
    mutationFn: (args: { id: number; pieces: number }) => api.setPieces(args),
    onMutate: async (args) => {
      await queryClient.cancelQueries({ queryKey: ["characters"] });
      const prev = queryClient.getQueryData<ListData>(["characters"]);
      queryClient.setQueryData<ListData>(["characters"], (old) =>
        old
          ? {
              ...old,
              characters: old.characters.map((c) =>
                c.id === args.id ? { ...c, pieces: args.pieces } : c,
              ),
            }
          : old,
      );
      return { prev };
    },
    onSuccess: (_r, args) => {
      const name = chars.find((c) => c.id === args.id)?.name ?? "Medal";
      showNotice(
        args.pieces >= 3
          ? `${name}: 3 keping, siap craft.`
          : `${name}: ${args.pieces} dari 3 keping.`,
      );
    },
    onError: (_e, _args, context) => {
      if (context?.prev) queryClient.setQueryData(["characters"], context.prev);
      showNotice("Gagal menyimpan kepingan. Coba lagi.", "error");
    },
    onSettled: invalidate,
  });

  const deleteChar = useMutation({
    mutationFn: (id: number) => api.deleteCharacter({ id }),
    onSuccess: (_r, id) => {
      const name = chars.find((c) => c.id === id)?.name ?? "Karakter";
      setDeletingId(null);
      showNotice(`${name} dihapus.`);
      invalidate();
    },
    onError: () => showNotice("Gagal menghapus. Coba lagi.", "error"),
  });

  /** Simpan urutan baru kartu yang tampil; tampilan langsung berubah. */
  const commitReorder = (orderedIds: number[]) => {
    const prev = queryClient.getQueryData<ListData>(["characters"]);
    queryClient.setQueryData<ListData>(["characters"], (old) =>
      old ? { ...old, characters: reorderVisible(old.characters, orderedIds) } : old,
    );
    setDragId(null);
    setDragOrder(null);
    dragRef.current = null;
    api
      .reorderCharacters({ orderedIds })
      .then(() => {
        showNotice("Urutan tersimpan.");
        invalidate();
      })
      .catch(() => {
        if (prev) queryClient.setQueryData(["characters"], prev);
        showNotice("Gagal menyimpan urutan. Coba lagi.", "error");
      });
  };

  const moveCard = (id: number, dir: -1 | 1) => {
    const ids = visible.map((c) => c.id);
    const idx = ids.indexOf(id);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= ids.length) return;
    const next = [...ids];
    const a = next[idx]!;
    next[idx] = next[swap]!;
    next[swap] = a;
    commitReorder(next);
  };

  const onDragStart = (e: ReactPointerEvent<HTMLElement>, id: number) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const order = visible.map((c) => c.id);
    dragRef.current = { id, original: order, order };
    setDragId(id);
    setDragOrder(order);
  };

  const onDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (e.clientY < 90) window.scrollBy(0, -14);
    else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
    const others = drag.order.filter((id) => id !== drag.id);
    const twoCol = window.innerWidth >= 1024;
    let insertAt = others.length;
    for (let i = 0; i < others.length; i++) {
      const el = cardRefs.current.get(others[i]!);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const before = twoCol
        ? e.clientY < rect.top + 4 ||
          (e.clientY <= rect.bottom - 4 && e.clientX < rect.left + rect.width / 2)
        : e.clientY < rect.top + rect.height / 2;
      if (before) {
        insertAt = i;
        break;
      }
    }
    const next = [...others.slice(0, insertAt), drag.id, ...others.slice(insertAt)];
    if (next.some((id, i) => id !== drag.order[i])) {
      drag.order = next;
      setDragOrder(next);
    }
  };

  const onDragEnd = () => {
    const drag = dragRef.current;
    if (!drag) return;
    const changed = drag.order.some((id, i) => id !== drag.original[i]);
    if (changed) {
      commitReorder(drag.order);
    } else {
      dragRef.current = null;
      setDragId(null);
      setDragOrder(null);
    }
  };

  const toggleSorting = () => {
    setSorting((v) => !v);
    setAdding(false);
    setEditingId(null);
    setDeletingId(null);
    setManagingTags(false);
  };

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3400);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!adding && !managingTags) return;
    const panel = panelRef.current;
    if (!panel) return;
    // Hanya gulir bila panel di luar tampilan (mis. dibuka dari header
    // lengket saat daftar sudah digulir); di puncak halaman panel sudah
    // terlihat persis di bawah header.
    const top = panel.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      panel.scrollIntoView({ block: "start" });
    }
  }, [adding, managingTags]);

  const photoChar = chars.find((c) => c.id === photoEditingId) ?? null;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <main className="mx-auto w-full max-w-xl px-4 pb-24 sm:px-6 md:max-w-2xl lg:max-w-5xl lg:px-8">
        <header className="pt-safe sticky top-0 z-40 -mx-4 bg-[var(--bg)]/95 px-4 pb-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex items-center gap-2 pt-3">
            <h1 className="num mr-auto whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em]">
              Medal warna{" "}
              <span className="font-normal text-[var(--dim)]">
                {visible.length === chars.length
                  ? chars.length
                  : `${visible.length}/${chars.length}`}
              </span>
            </h1>
            <button
              type="button"
              onClick={() => {
                setAdding((v) => !v);
                setSorting(false);
              }}
              aria-expanded={adding}
              className={`flex shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-semibold ${
                adding
                  ? "bg-[var(--surface2)] text-[var(--accent)]"
                  : "bg-[var(--accent)] text-[var(--on-accent)]"
              }`}
            >
              <Plus className="h-4 w-4" aria-hidden /> Tambah
            </button>
            <button
              type="button"
              onClick={toggleSorting}
              aria-pressed={sorting}
              aria-label={sorting ? "Selesai urutkan" : "Urutkan"}
              className={`flex min-w-11 shrink-0 items-center justify-center gap-1 px-2 text-sm ${
                sorting ? "font-semibold text-[var(--accent)]" : "font-medium text-[var(--dim)]"
              }`}
            >
              <ArrowUpDown className="h-4 w-4" aria-hidden />
              <span className="hidden min-[430px]:inline">
                {sorting ? "Selesai" : "Urutkan"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setManagingTags((v) => !v);
                setSorting(false);
              }}
              aria-expanded={managingTags}
              aria-pressed={managingTags}
              aria-label="Atur tag"
              className={`flex min-w-11 shrink-0 items-center justify-center gap-1 px-2 text-sm ${
                managingTags ? "font-semibold text-[var(--accent)]" : "font-medium text-[var(--dim)]"
              }`}
            >
              <Tags className="h-4 w-4" aria-hidden /> Tag
            </button>
          </div>

          <div className="relative mt-2 max-w-xl">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]"
              aria-hidden
            />
            <input
              aria-label="Cari nama karakter"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama"
              className="min-h-11 w-full rounded-[10px] bg-[var(--surface2)] py-2.5 pl-9 pr-11 text-[15px] placeholder:text-[var(--dim)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian"
                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[var(--dim)]"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>

          <section aria-label="Filter tag" className="mt-2">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
              <FilterChip
                label={`Semua ${chars.length}`}
                active={effectiveFilter.kind === "all"}
                onClick={() => setFilter({ kind: "all" })}
              />
              <FilterChip
                label={`Tanpa tag ${untaggedCount}`}
                active={effectiveFilter.kind === "untagged"}
                onClick={() => setFilter({ kind: "untagged" })}
              />
              {tags.map((t) => {
                const c = colorOf(t.color);
                const active = effectiveFilter.kind === "tag" && effectiveFilter.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={`Filter tag ${t.name}, ${t.count} medal`}
                    onClick={() => setFilter({ kind: "tag", id: t.id })}
                    className={`num flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] ${
                      active
                        ? "font-semibold"
                        : "bg-[var(--surface2)] font-medium text-[var(--dim)]"
                    }`}
                    style={active ? { backgroundColor: c.bg, color: c.fg } : undefined}
                  >
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: active ? c.fg : c.bg }}
                    />
                    {t.name} {t.count}
                  </button>
                );
              })}
            </div>
          </section>
        </header>

        <div ref={panelRef}>
          {sorting && (
            <p className="mt-2 text-[13px] text-[var(--dim)]">
              Geser pegangan, atau ketuk Naik/Turun.
              {filterActive && " Hanya yang tampil yang berpindah."}
            </p>
          )}

          {managingTags && (
            <TagManager tags={tags} onChanged={invalidate} onNotice={showNotice} />
          )}

          {adding && (
            <CharacterForm
              title="Tambah karakter"
              submitLabel="Tambah"
              tags={tags}
              initialTagIds={effectiveFilter.kind === "tag" ? [effectiveFilter.id] : []}
              onCancel={() => setAdding(false)}
              onSubmit={async (values) => {
                await api.addCharacter(values);
                setAdding(false);
                showNotice(`${values.name} ditambahkan.`);
                invalidate();
              }}
            />
          )}
        </div>

        {filterActive && data.data && (
          <p className="sr-only" aria-live="polite">
            {visible.length} dari {chars.length} medal tampil
          </p>
        )}

        <section
          aria-label="Daftar karakter"
          aria-busy={data.isPending}
          className="mt-1 lg:grid lg:grid-cols-2 lg:gap-x-12"
        >
          {data.isPending && (
            <>
              <p className="sr-only" role="status">
                Memuat daftar medal…
              </p>
              <SkeletonRows />
            </>
          )}
          {data.error && (
            <div className="py-10 text-center lg:col-span-2">
              <p className="text-sm text-[var(--dim)]">
                Gagal memuat data. Periksa koneksi, lalu coba lagi.
              </p>
              <button
                type="button"
                onClick={() => data.refetch()}
                className="mt-3 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)]"
              >
                Coba lagi
              </button>
            </div>
          )}
          {data.data && visible.length === 0 && (
            <div className="py-10 text-center lg:col-span-2">
              <p className="mx-auto max-w-sm text-sm text-[var(--dim)]">
                {chars.length === 0
                  ? "Belum ada karakter. Ketuk Tambah untuk mulai mencatat."
                  : effectiveFilter.kind === "tag"
                    ? `Belum ada medal dengan tag ${tagsById.get(effectiveFilter.id)?.name ?? ""}. Pasang lewat Edit medal, atau lihat semua.`
                    : effectiveFilter.kind === "untagged"
                      ? "Semua medal sudah punya tag."
                      : "Tidak ada nama yang cocok dengan pencarian ini."}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {search.trim() !== "" && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="rounded-full bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
                  >
                    Hapus pencarian
                  </button>
                )}
                {effectiveFilter.kind !== "all" && (
                  <button
                    type="button"
                    onClick={() => setFilter({ kind: "all" })}
                    className="rounded-full bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
                  >
                    Lihat semua
                  </button>
                )}
                {chars.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setAdding(true)}
                    className="rounded-full bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--on-accent)]"
                  >
                    Tambah karakter
                  </button>
                )}
              </div>
            </div>
          )}
          {visible.map((c, i) => (
            <CharacterCard
              key={c.id}
              character={c}
              tags={c.tagIds
                .map((id) => tagsById.get(id))
                .filter((t): t is Tag => t != null)}
              allTags={tags}
              sorting={sorting}
              dragging={dragId === c.id}
              isFirst={i === 0}
              isLast={i === visible.length - 1}
              cardRef={(el) => {
                if (el) cardRefs.current.set(c.id, el);
                else cardRefs.current.delete(c.id);
              }}
              onDragStart={(e) => onDragStart(e, c.id)}
              onDragMove={onDragMove}
              onDragEnd={onDragEnd}
              onMoveUp={() => moveCard(c.id, -1)}
              onMoveDown={() => moveCard(c.id, 1)}
              onPieces={(pieces) => setPieces.mutate({ id: c.id, pieces })}
              onEditPhoto={() => setPhotoEditingId(c.id)}
              editing={editingId === c.id}
              onEdit={() => {
                setEditingId(editingId === c.id ? null : c.id);
                setDeletingId(null);
              }}
              deleting={deletingId === c.id}
              onDeleteAsk={() => setDeletingId(deletingId === c.id ? null : c.id)}
              onDeleteConfirm={() => deleteChar.mutate(c.id)}
              deletePending={deleteChar.isPending}
              onSaved={(msg) => {
                setEditingId(null);
                showNotice(msg);
                invalidate();
              }}
            />
          ))}
        </section>
      </main>

      {notice && (
        <div
          key={notice.id}
          role={notice.kind === "error" ? "alert" : "status"}
          className="bottom-safe-offset-4 fixed inset-x-4 z-[60] mx-auto flex max-w-sm items-center gap-2 rounded-full px-4 py-3 text-sm font-medium shadow-lg"
          style={
            notice.kind === "error"
              ? { backgroundColor: "#b91c1c", color: "#ffffff" }
              : { backgroundColor: "var(--accent)", color: "var(--on-accent)" }
          }
        >
          {notice.kind === "error" ? (
            <X className="h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <Check className="h-4 w-4 shrink-0" aria-hidden />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      {photoChar && (
        <PhotoEditor
          name={photoChar.name}
          currentPhoto={displayPhoto(photoChar)}
          canRestoreDefault={
            photoChar.hasDefaultPhoto &&
            (photoChar.photoUrl != null || photoChar.photoHidden)
          }
          onClose={() => setPhotoEditingId(null)}
          onSavePhoto={async (photo) => {
            await api.setCharacterPhoto({ id: photoChar.id, photo });
            showNotice(`Foto ${photoChar.name} tersimpan.`);
            invalidate();
          }}
          onRestoreDefault={async () => {
            await api.restoreDefaultPhoto({ id: photoChar.id });
            showNotice(`Foto awal ${photoChar.name} dikembalikan.`);
            invalidate();
          }}
          onRemovePhoto={async () => {
            await api.removeCharacterPhoto({ id: photoChar.id });
            showNotice(`Foto ${photoChar.name} dihapus.`);
            invalidate();
          }}
        />
      )}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Filter ${label}`}
      onClick={onClick}
      className={`num min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 text-[13px] ${
        active
          ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
          : "bg-[var(--surface2)] font-medium text-[var(--dim)]"
      }`}
    >
      {label}
    </button>
  );
}

function SkeletonRows() {
  return (
    <div aria-hidden className="lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-x-12">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="flex items-center gap-3 border-b border-[var(--border)] py-3"
        >
          <div className="h-[52px] w-[52px] shrink-0 animate-pulse rounded-[10px] bg-[var(--surface2)]" />
          <div className="min-w-0 flex-1">
            <div className="h-4 w-2/5 animate-pulse rounded bg-[var(--surface2)]" />
            <div className="mt-2 h-3.5 w-3/5 animate-pulse rounded bg-[var(--surface2)]" />
          </div>
          <div className="h-2.5 w-[148px] shrink-0 animate-pulse rounded-full bg-[var(--surface2)]" />
        </div>
      ))}
    </div>
  );
}

function ColorPicker({
  value,
  onChange,
  label,
}: {
  value: TagColor;
  onChange: (c: TagColor) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {TAG_COLORS.map((c) => (
        <button
          key={c.key}
          type="button"
          aria-pressed={value === c.key}
          aria-label={`${label}: ${c.label}`}
          onClick={() => onChange(c.key)}
          className={`flex h-11 w-11 items-center justify-center rounded-full ${
            value === c.key ? "outline-2 outline-[var(--text)] outline-offset-2" : ""
          }`}
          style={{ backgroundColor: c.bg, color: c.fg }}
        >
          {value === c.key && <Check className="h-4 w-4" aria-hidden />}
        </button>
      ))}
    </div>
  );
}

function TagManager({
  tags,
  onChanged,
  onNotice,
}: {
  tags: Tag[];
  onChanged: () => void;
  onNotice: (msg: string) => void;
}) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<TagColor>("oranye");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<TagColor>("oranye");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState<{ where: "new" | "edit"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan tag. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      aria-label="Atur tag"
      className="mt-3 max-w-xl rounded-[14px] bg-[var(--surface)] p-4"
    >
      <h2 className="text-sm font-semibold">Atur tag</h2>
      {tags.length === 0 ? (
        <p className="mt-1 text-[13px] text-[var(--dim)]">Belum ada tag.</p>
      ) : (
        <ul className="mt-2 flex flex-col">
          {tags.map((t) => {
            const c = colorOf(t.color);
            return (
              <li key={t.id} className="border-b border-[var(--border)] py-1 last:border-b-0">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: c.bg }}
                  />
                  <span className="num min-w-0 truncate text-sm font-medium">
                    {t.name}
                    <span className="text-[var(--dim)]"> · {t.count} medal</span>
                  </span>
                  <span className="flex-1" />
                  <button
                    type="button"
                    aria-expanded={editingId === t.id}
                    aria-label={`Edit tag ${t.name}`}
                    onClick={() => {
                      setEditingId(editingId === t.id ? null : t.id);
                      setEditName(t.name);
                      setEditColor(t.color);
                      setDeletingId(null);
                      setError("");
                    }}
                    className="flex items-center gap-1 px-2 text-[13px] font-medium text-[var(--accent)]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden /> Edit
                  </button>
                  <button
                    type="button"
                    aria-expanded={deletingId === t.id}
                    aria-label={`Hapus tag ${t.name}`}
                    onClick={() => {
                      setDeletingId(deletingId === t.id ? null : t.id);
                      setEditingId(null);
                      setError("");
                    }}
                    className="flex items-center gap-1 px-2 text-[13px] font-medium text-[var(--danger)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden /> Hapus
                  </button>
                </div>

                {editingId === t.id && (
                  <form
                    noValidate
                    aria-label={`Edit tag ${t.name}`}
                    className="flex flex-col gap-2 pb-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!editName.trim()) {
                        setFieldError({ where: "edit", msg: "Nama tag tidak boleh kosong." });
                        return;
                      }
                      setFieldError(null);
                      void run(async () => {
                        await api.updateTag({
                          id: t.id,
                          name: editName.trim(),
                          color: editColor,
                        });
                        setEditingId(null);
                        onNotice(`Tag ${editName.trim()} tersimpan.`);
                      });
                    }}
                  >
                    <label className="block">
                      <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">Nama tag</span>
                      <input
                        aria-label={`Nama tag ${t.name}`}
                        {...FIELDS.updateTag.name}
                        value={editName}
                        aria-invalid={fieldError?.where === "edit"}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          if (fieldError?.where === "edit") setFieldError(null);
                        }}
                        className="w-full min-h-11 rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
                      />
                      {fieldError?.where === "edit" && (
                        <span role="alert" className="mt-1.5 block text-[13px] font-medium text-[var(--danger)]">
                          {fieldError.msg}
                        </span>
                      )}
                    </label>
                    <ColorPicker
                      value={editColor}
                      onChange={setEditColor}
                      label={`Warna tag ${t.name}`}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2 text-sm font-medium text-[var(--dim)]"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-2 text-sm font-semibold text-[var(--accent)] disabled:opacity-50"
                      >
                        {busy ? "Menyimpan…" : "Simpan tag"}
                      </button>
                    </div>
                  </form>
                )}

                {deletingId === t.id && (
                  <div className="pb-2">
                    <p className="text-[13px]">
                      Hapus tag {t.name}? Lepas dari {t.count} medal, karakternya
                      tetap ada.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Ya, hapus tag ${t.name}`}
                        onClick={() =>
                          void run(async () => {
                            await api.deleteTag({ id: t.id });
                            setDeletingId(null);
                            onNotice(`Tag ${t.name} dihapus.`);
                          })
                        }
                        className="px-1 text-[13px] font-semibold text-[var(--danger)] disabled:opacity-50"
                      >
                        {busy ? "Menghapus…" : "Ya, hapus tag"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="px-1 text-[13px] font-medium text-[var(--dim)]"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form
        noValidate
        aria-label="Tambah tag baru"
        className="mt-3 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newName.trim()) {
            setFieldError({ where: "new", msg: "Nama tag tidak boleh kosong." });
            return;
          }
          setFieldError(null);
          void run(async () => {
            await api.addTag({ name: newName.trim(), color: newColor });
            onNotice(`Tag ${newName.trim()} ditambahkan.`);
            setNewName("");
          });
        }}
      >
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">Tag baru</span>
          <input
            aria-label="Nama tag baru"
            {...FIELDS.addTag.name}
            value={newName}
            aria-invalid={fieldError?.where === "new"}
            onChange={(e) => {
              setNewName(e.target.value);
              if (fieldError?.where === "new") setFieldError(null);
            }}
            placeholder="cth. Push sekarang"
            className="w-full min-h-11 rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
          />
          {fieldError?.where === "new" && (
            <span role="alert" className="mt-1.5 block text-[13px] font-medium text-[var(--danger)]">
              {fieldError.msg}
            </span>
          )}
        </label>
        <ColorPicker value={newColor} onChange={setNewColor} label="Warna tag baru" />
        {error && (
          <p role="alert" className="text-[13px] font-medium text-[var(--danger)]">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex items-center gap-1 self-start px-1 text-sm font-semibold text-[var(--accent)] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {busy ? "Menyimpan…" : "Tambah tag"}
        </button>
      </form>
    </div>
  );
}

function CharacterCard({
  character: c,
  tags,
  allTags,
  sorting,
  dragging,
  isFirst,
  isLast,
  cardRef,
  onDragStart,
  onDragMove,
  onDragEnd,
  onMoveUp,
  onMoveDown,
  onPieces,
  onEditPhoto,
  editing,
  onEdit,
  deleting,
  onDeleteAsk,
  onDeleteConfirm,
  deletePending,
  onSaved,
}: {
  character: Character;
  tags: Tag[];
  allTags: Tag[];
  sorting: boolean;
  dragging: boolean;
  isFirst: boolean;
  isLast: boolean;
  cardRef: (el: HTMLElement | null) => void;
  onDragStart: (e: ReactPointerEvent<HTMLElement>) => void;
  onDragMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onPieces: (pieces: number) => void;
  onEditPhoto: () => void;
  editing: boolean;
  onEdit: () => void;
  deleting: boolean;
  onDeleteAsk: () => void;
  onDeleteConfirm: () => void;
  deletePending: boolean;
  onSaved: (msg: string) => void;
}) {
  const photo = displayPhoto(c);
  const sisaText = sisa(c);
  const tercapai = sisaText === "Target tercapai";

  const photoEl = photo ? (
    <img
      src={photo}
      alt={`Foto ${c.name}`}
      width={450}
      height={450}
      loading="lazy"
      className="h-[52px] w-[52px] shrink-0 rounded-[10px] object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]"
    >
      {c.name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );

  const scoreText =
    c.score == null && c.target == null
      ? "Belum ada score"
      : `${fmt(c.score)} dari ${fmt(c.target)}`;
  const info = (
      <span className="block min-w-0">
        <span className="block truncate text-[15px] font-semibold leading-snug tracking-[-0.01em]">
          {c.name}
        </span>
        <span className="num mt-0.5 block truncate text-[13px] text-[var(--dim)]">
          {scoreText}
          {sisaText && (
            <span
              className={
                tercapai
                  ? "font-semibold text-[var(--accent)]"
                  : "font-medium text-[var(--accent)]"
              }
            >
              {"  ·  "}
              {sisaText}
            </span>
          )}
        </span>
        {tags.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
            {tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center gap-1 text-xs text-[var(--dim)]"
              >
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: colorOf(t.color).bg }}
                />
                {t.name}
              </span>
            ))}
          </span>
        )}
      </span>
  );

  return (
    <article
      ref={cardRef}
      className={`border-b border-[var(--border)] py-3 ${editing && !sorting ? "lg:col-span-2" : ""} ${dragging ? "rounded-[10px] bg-[var(--surface)]" : ""}`}
    >
      <div className="flex items-start gap-3">
        {sorting && (
          <button
            type="button"
            aria-label={`Geser untuk memindahkan ${c.name}`}
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            onContextMenu={(e) => e.preventDefault()}
            className="flex w-11 shrink-0 touch-none select-none items-center justify-center self-stretch text-[var(--dim)] active:text-[var(--accent)]"
          >
            <GripVertical className="h-5 w-5" aria-hidden />
          </button>
        )}
        {sorting ? (
          <>
            {photoEl}
            <div className="min-w-0 flex-1">{info}</div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onEditPhoto}
              aria-label={`Edit foto ${c.name}`}
              className="relative h-[52px] w-[52px] shrink-0 self-start rounded-[10px]"
            >
              {photoEl}
              <span
                aria-hidden
                className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white"
              >
                <Pencil className="h-3 w-3" aria-hidden />
              </span>
            </button>
            <button
              type="button"
              onClick={onEdit}
              aria-expanded={editing}
              aria-label={`Edit ${c.name}`}
              className="min-w-0 flex-1 text-left"
            >
              {info}
            </button>
          </>
        )}
        {!sorting && (
          <div className="shrink-0 self-center">
            <PiecesControl
              value={c.pieces}
              onChange={onPieces}
              label={`Kepingan ${c.name}`}
            />
          </div>
        )}
        {sorting && (
          <div className="flex shrink-0 flex-col gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={onMoveUp}
              aria-label={`Naikkan ${c.name}`}
              className="flex min-h-11 shrink-0 items-center gap-0.5 px-1.5 text-[13px] font-medium text-[var(--dim)] disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" aria-hidden /> Naik
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={onMoveDown}
              aria-label={`Turunkan ${c.name}`}
              className="flex min-h-11 shrink-0 items-center gap-0.5 px-1.5 text-[13px] font-medium text-[var(--dim)] disabled:opacity-30"
            >
              <ChevronDown className="h-4 w-4" aria-hidden /> Turun
            </button>
          </div>
        )}
      </div>

      {editing && !sorting && (
        <>
          <CharacterForm
            title={`Edit ${c.name}`}
            submitLabel="Simpan"
            initial={c}
            tags={allTags}
            currentPhoto={photo}
            onEditPhoto={onEditPhoto}
            onCancel={onEdit}
            onSubmit={async (values) => {
              await api.updateCharacter({ id: c.id, ...values });
              onSaved(`Catatan ${values.name} tersimpan.`);
            }}
          />
          {deleting ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-[13px]">Hapus {c.name} dari catatan?</p>
              <button
                type="button"
                disabled={deletePending}
                onClick={onDeleteConfirm}
                aria-label={`Ya, hapus ${c.name}`}
                className="px-1 text-[13px] font-semibold text-[var(--danger)] disabled:opacity-50"
              >
                {deletePending ? "Menghapus…" : "Ya, hapus"}
              </button>
              <button
                type="button"
                onClick={onDeleteAsk}
                className="px-1 text-[13px] font-medium text-[var(--dim)]"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onDeleteAsk}
              aria-expanded={deleting}
              aria-label={`Hapus ${c.name}`}
              className="mt-1 flex items-center gap-1 px-1 text-[13px] font-medium text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus medal
            </button>
          )}
        </>
      )}
    </article>
  );
}

/**
 * Kepingan medal sebagai 3 segmen yang terisi bertahap menuju craft.
 * Ketuk segmen untuk mengisi sampai segmen itu; ketuk segmen terisi
 * terakhir untuk menguranginya satu. 3 terisi = Siap craft (amber).
 */
function PiecesControl({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (pieces: number) => void;
  label: string;
}) {
  const siap = value >= 3;
  return (
    <div className="flex w-[148px] flex-col" role="group"
      aria-label={`${label}: ${value} dari 3${siap ? ", siap craft" : ""}`}>
      <div className="flex gap-2">
        {[1, 2, 3].map((n) => {
          const filled = value >= n;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={filled}
              aria-label={`${label} jadi ${n} dari 3`}
              onClick={() => onChange(value === n ? n - 1 : n)}
              className="flex min-h-11 w-11 items-center justify-center px-[3px]"
            >
              <span
                aria-hidden
                className="h-2.5 w-full rounded-full transition-colors duration-150"
                style={{
                  backgroundColor: filled
                    ? siap
                      ? "var(--craft-fill)"
                      : "var(--accent)"
                    : "transparent",
                  boxShadow: filled
                    ? undefined
                    : "inset 0 0 0 1.5px var(--track)",
                }}
              />
            </button>
          );
        })}
      </div>
      <span
        aria-hidden
        className={`num -mt-1 text-center text-xs leading-tight ${
          siap
            ? "font-semibold text-[var(--craft)]"
            : "font-medium text-[var(--dim)]"
        }`}
      >
        {siap ? "Siap craft" : `${value} keping`}
      </span>
    </div>
  );
}

function TagPicker({
  tags,
  selectedIds,
  onSelectedChange,
  pendingNew,
  onPendingChange,
}: {
  tags: Tag[];
  selectedIds: number[];
  onSelectedChange: (ids: number[]) => void;
  pendingNew: NewTag[];
  onPendingChange: (tags: NewTag[]) => void;
}) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<TagColor>("biru");
  const [hint, setHint] = useState("");

  const createPending = () => {
    const name = newName.trim();
    if (!name) {
      setHint("Nama tag tidak boleh kosong.");
      return;
    }
    const existing = tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      if (!selectedIds.includes(existing.id)) {
        onSelectedChange([...selectedIds, existing.id]);
      }
      setHint(`Tag ${existing.name} sudah ada, langsung dicentang.`);
      setNewName("");
      return;
    }
    if (pendingNew.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      setHint("Tag itu sudah ada di daftar tag baru di atas.");
      return;
    }
    onPendingChange([...pendingNew, { name, color: newColor }]);
    setNewName("");
    setHint("");
  };

  return (
    <div>
      <span className="mb-1 block text-[13px] font-medium text-[var(--dim)]">
        Tag (boleh lebih dari satu)
      </span>
      {tags.length === 0 && pendingNew.length === 0 && (
        <p className="mb-1 text-[13px] text-[var(--dim)]">Belum ada tag.</p>
      )}
      {(tags.length > 0 || pendingNew.length > 0) && (
        <div className="mb-2 flex flex-wrap gap-2">
          {tags.map((t) => {
            const col = colorOf(t.color);
            const selected = selectedIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={selected}
                aria-label={`Tag ${t.name}`}
                onClick={() =>
                  onSelectedChange(
                    selected
                      ? selectedIds.filter((id) => id !== t.id)
                      : [...selectedIds, t.id],
                  )
                }
                className={`flex items-center gap-1.5 rounded-full px-3 text-[13px] ${
                  selected ? "font-semibold" : "bg-[var(--surface2)] font-medium text-[var(--dim)]"
                }`}
                style={selected ? { backgroundColor: col.bg, color: col.fg } : undefined}
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: selected ? col.fg : col.bg }}
                />
                {t.name}
                {selected && <Check className="h-4 w-4" aria-hidden />}
              </button>
            );
          })}
          {pendingNew.map((t) => {
            const col = colorOf(t.color);
            return (
              <span
                key={t.name.toLowerCase()}
                className="flex min-h-11 items-center gap-1 rounded-full pl-3 pr-0 text-[13px] font-semibold"
                style={{ backgroundColor: col.bg, color: col.fg }}
              >
                {t.name} (baru)
                <button
                  type="button"
                  aria-label={`Batalkan tag baru ${t.name}`}
                  onClick={() =>
                    onPendingChange(pendingNew.filter((p) => p.name !== t.name))
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-full"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </span>
            );
          })}
        </div>
      )}
      <div className="flex gap-2">
        <input
          aria-label="Nama tag baru untuk medal ini"
          {...FIELDS.addTag.name}
          required={false}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Buat tag baru…"
          className="min-w-0 flex-1 min-h-11 rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
        />
        <button
          type="button"
          onClick={createPending}
          className="flex shrink-0 items-center gap-1 px-1 text-sm font-semibold text-[var(--accent)]"
        >
          <Plus className="h-4 w-4" aria-hidden /> Buat tag
        </button>
      </div>
      <div className="mt-2">
        <ColorPicker
          value={newColor}
          onChange={setNewColor}
          label="Warna tag baru untuk medal ini"
        />
      </div>
      {hint && (
        <p role="status" className="mt-1 text-[13px] font-medium text-[var(--accent)]">
          {hint}
        </p>
      )}
    </div>
  );
}

type FormValues = {
  name: string;
  target: number | null;
  score: number | null;
  pieces: number;
  photo: Photo | null;
  removePhoto?: boolean;
  tagIds: number[];
  newTags: NewTag[];
};

function CharacterForm({
  title,
  submitLabel,
  initial,
  tags,
  initialTagIds,
  currentPhoto,
  onEditPhoto,
  onCancel,
  onSubmit,
}: {
  title: string;
  submitLabel: string;
  initial?: Character;
  tags: Tag[];
  initialTagIds?: number[];
  /** Foto yang sedang tampil (mode edit); diubah lewat editor foto, bukan saat Simpan form. */
  currentPhoto?: string | null;
  onEditPhoto?: () => void;
  onCancel: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [target, setTarget] = useState(
    initial?.target == null ? "" : initial.target.toLocaleString("id-ID"),
  );
  const [score, setScore] = useState(
    initial?.score == null ? "" : initial.score.toLocaleString("id-ID"),
  );
  const [pieces, setPieces] = useState(initial?.pieces ?? 0);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    initial?.tagIds ?? initialTagIds ?? [],
  );
  const [pendingNewTags, setPendingNewTags] = useState<NewTag[]>([]);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [saving, setSaving] = useState(false);
  const nameErrorId = useId();

  const sisaPreview = sisa({ target: parseNum(target), score: parseNum(score) });

  return (
    <form
      noValidate
      aria-label={title}
      className="mt-3 flex max-w-xl flex-col gap-3 rounded-[14px] bg-[var(--surface)] p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) {
          setNameError("Nama tidak boleh kosong.");
          return;
        }
        setNameError("");
        setSaving(true);
        setError("");
        try {
          await onSubmit({
            name: name.trim(),
            target: parseNum(target),
            score: parseNum(score),
            pieces,
            // Mode edit: foto diubah langsung lewat editor foto, form tidak menimpanya.
            photo: initial ? null : photo,
            removePhoto: false,
            tagIds: selectedTagIds,
            newTags: pendingNewTags,
          });
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi.",
          );
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label={`Tutup form ${title}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--dim)]"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">Nama</span>
        <input
          aria-label="Nama karakter"
          {...FIELDS.addCharacter.name}
          value={name}
          aria-invalid={nameError !== ""}
          aria-describedby={nameError ? nameErrorId : undefined}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError("");
          }}
          placeholder="cth. Gunko"
          className="w-full min-h-11 rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
        />
        {nameError && (
          <span id={nameErrorId} role="alert" className="mt-1.5 block text-[13px] font-medium text-[var(--danger)]">
            {nameError}
          </span>
        )}
      </label>

      <div className="grid grid-cols-2 gap-2">
        <NumField label="Target score" value={target} onChange={setTarget} />
        <NumField label="Score" value={score} onChange={setScore} />
      </div>
      {sisaPreview && (
        <p
          className={`num text-[13px] font-medium ${
            sisaPreview === "Target tercapai" ? "font-semibold text-[var(--accent)]" : "text-[var(--accent)]"
          }`}
        >
          {sisaPreview}
        </p>
      )}

      <div>
        <span className="mb-1 block text-[13px] font-medium text-[var(--dim)]">
          Kepingan (craft perlu 3x)
        </span>
        <PiecesControl value={pieces} onChange={setPieces} label="Kepingan" />
      </div>

      <TagPicker
        tags={tags}
        selectedIds={selectedTagIds}
        onSelectedChange={setSelectedTagIds}
        pendingNew={pendingNewTags}
        onPendingChange={setPendingNewTags}
      />

      <div>
        <span className="mb-1 block text-[13px] font-medium text-[var(--dim)]">Foto</span>
        <div className="flex flex-wrap items-center gap-3">
          {initial ? (
            currentPhoto ? (
              <img
                src={currentPhoto}
                alt={`Foto ${initial.name}`}
                className="h-[52px] w-[52px] shrink-0 rounded-[10px] object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]"
              >
                {initial.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
            )
          ) : (
            photoPreview && (
              <img
                src={photoPreview}
                alt="Pratinjau foto baru"
                className="h-[52px] w-[52px] shrink-0 rounded-[10px] object-cover"
              />
            )
          )}
          <button
            type="button"
            onClick={() => (initial ? onEditPhoto?.() : setPhotoEditorOpen(true))}
            aria-label={initial ? `Ubah foto ${initial.name}` : "Pilih foto karakter baru"}
            className="flex items-center gap-1.5 px-1 text-sm font-semibold text-[var(--accent)]"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            {initial ? "Ubah foto" : photoPreview ? "Ubah foto" : "Pilih foto"}
          </button>
          {!initial && photoPreview && (
            <button
              type="button"
              onClick={() => {
                setPhoto(null);
                setPhotoPreview(null);
              }}
              className="px-1 text-sm font-medium text-[var(--danger)]"
            >
              Hapus foto
            </button>
          )}
        </div>
        {!initial && photoEditorOpen && (
          <PhotoEditor
            name={name.trim() || "karakter baru"}
            currentPhoto={photoPreview}
            canRestoreDefault={false}
            onClose={() => setPhotoEditorOpen(false)}
            onSavePhoto={async (p) => {
              setPhoto(p);
              setPhotoPreview(`data:${p.mimeType};base64,${p.dataBase64}`);
            }}
            onRemovePhoto={
              photoPreview
                ? async () => {
                    setPhoto(null);
                    setPhotoPreview(null);
                  }
                : undefined
            }
          />
        )}
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-medium text-[var(--danger)]">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-2 text-sm font-medium text-[var(--dim)]"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
        >
          {saving ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">{label}</span>
      <input
        aria-label={label}
        inputMode="numeric"
        pattern="[0-9.]*"
        value={value}
        placeholder="Kosong"
        onChange={(e) => {
          const n = parseNum(e.target.value);
          onChange(n == null ? "" : n.toLocaleString("id-ID"));
        }}
        className="num w-full min-h-11 rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
      />
    </label>
  );
}

/**
 * Editor foto satu medal: pilih dari galeri/kamera atau potong ulang foto
 * yang sedang dipakai, geser + zoom (slider/cubit) + putar 90°, hasil
 * potongan persegi 600x600 JPEG disimpan lewat onSavePhoto.
 */
function PhotoEditor({
  name,
  currentPhoto,
  canRestoreDefault,
  onClose,
  onSavePhoto,
  onRestoreDefault,
  onRemovePhoto,
}: {
  name: string;
  currentPhoto: string | null;
  /** Foto bawaan ada tapi sedang tertimpa foto custom / disembunyikan. */
  canRestoreDefault: boolean;
  onClose: () => void;
  onSavePhoto: (photo: Photo) => Promise<void>;
  onRestoreDefault?: () => Promise<void>;
  onRemovePhoto?: () => Promise<void>;
}) {
  const [view, setView] = useState<"menu" | "crop">("menu");
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState(320);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const cropRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number; midX: number; midY: number } | null>(
    null,
  );

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => trigger?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  useEffect(() => {
    if (view !== "crop") return;
    const el = cropRef.current;
    if (!el) return;
    const measure = () => setSize(el.clientWidth || 320);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  const effDims = (img: HTMLImageElement, rot: number) =>
    rot % 180 === 0
      ? { w: img.naturalWidth, h: img.naturalHeight }
      : { w: img.naturalHeight, h: img.naturalWidth };

  const clampOffset = (
    o: { x: number; y: number },
    img: HTMLImageElement,
    rot: number,
    z: number,
    s: number,
  ) => {
    const eff = effDims(img, rot);
    const scale = (s / Math.min(eff.w, eff.h)) * z;
    const maxX = Math.max(0, (eff.w * scale - s) / 2);
    const maxY = Math.max(0, (eff.h * scale - s) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, o.x)),
      y: Math.min(maxY, Math.max(-maxY, o.y)),
    };
  };

  const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("load"));
      img.src = src;
    });

  const startCrop = (img: HTMLImageElement) => {
    setSource(img);
    setRotation(0);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError("");
    setConfirmRemove(false);
    setView("crop");
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("File itu bukan gambar. Pilih foto JPG atau PNG.");
      return;
    }
    if (file.size > 25_000_000) {
      setError("Foto terlalu besar (maks 25 MB). Pilih foto lain.");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrls.current.push(url);
    try {
      startCrop(await loadImage(url));
    } catch {
      setError("Foto tidak bisa dibaca. Coba foto JPG atau PNG lain.");
    }
  };

  const recropCurrent = async () => {
    if (!currentPhoto) return;
    setBusy(true);
    setError("");
    try {
      let src = currentPhoto;
      if (/^https?:\/\//.test(currentPhoto)) {
        // Ambil sebagai blob agar canvas tidak terkunci lintas-origin.
        const res = await fetch(currentPhoto);
        if (res.ok) {
          src = URL.createObjectURL(await res.blob());
          objectUrls.current.push(src);
        }
      }
      startCrop(await loadImage(src));
    } catch {
      setError(
        "Foto yang sedang dipakai tidak bisa dipotong ulang. Pilih foto baru dari galeri.",
      );
    } finally {
      setBusy(false);
    }
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan foto. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const saveCrop = () =>
    run(async () => {
      if (!source) return;
      const out = 600;
      const canvas = document.createElement("canvas");
      canvas.width = out;
      canvas.height = out;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Editor foto tidak didukung browser ini.");
      const eff = effDims(source, rotation);
      const scale = (size / Math.min(eff.w, eff.h)) * zoom;
      const k = out / size;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, out, out);
      ctx.translate(out / 2 + offset.x * k, out / 2 + offset.y * k);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale * k, scale * k);
      ctx.drawImage(source, -source.naturalWidth / 2, -source.naturalHeight / 2);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.88),
      );
      if (!blob) {
        throw new Error(
          "Foto ini tidak bisa dipotong ulang. Pilih foto baru dari galeri.",
        );
      }
      await onSavePhoto(await fileToBase64(blob));
    });

  const applyZoom = (z: number) => {
    const next = Math.min(4, Math.max(1, z));
    setZoom(next);
    if (source) setOffset((o) => clampOffset(o, source, rotation, next, size));
  };

  const rotate = () => {
    const next = (rotation + 90) % 360;
    setRotation(next);
    if (source) setOffset((o) => clampOffset(o, source, next, zoom, size));
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (a && b) {
        pinch.current = {
          dist: Math.hypot(a.x - b.x, a.y - b.y),
          zoom,
          midX: (a.x + b.x) / 2,
          midY: (a.y + b.y) / 2,
        };
      }
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !source) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const nextZoom = Math.min(
        4,
        Math.max(1, pinch.current.zoom * (dist / Math.max(1, pinch.current.dist))),
      );
      const dx = midX - pinch.current.midX;
      const dy = midY - pinch.current.midY;
      pinch.current = { ...pinch.current, midX, midY };
      setZoom(nextZoom);
      setOffset((o) =>
        clampOffset({ x: o.x + dx, y: o.y + dy }, source, rotation, nextZoom, size),
      );
    } else if (pointers.current.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      setOffset((o) =>
        clampOffset({ x: o.x + dx, y: o.y + dy }, source, rotation, zoom, size),
      );
    }
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const eff = source ? effDims(source, rotation) : null;
  const displayScale =
    source && eff ? (size / Math.min(eff.w, eff.h)) * zoom : 1;

  const menuButton =
    "flex w-full items-center gap-3 rounded-[10px] px-2 text-left text-[15px] font-medium hover:bg-[var(--surface2)] disabled:opacity-50";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit foto ${name}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <div className="pb-safe relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-[var(--surface)] px-5 pt-4 text-[var(--text)] sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="truncate text-[15px] font-semibold">Edit foto {name}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup editor foto"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--dim)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {view === "menu" ? (
          <div className="pb-5">
            <div className="mt-3 flex justify-center">
              {currentPhoto ? (
                <img
                  src={currentPhoto}
                  alt={`Foto ${name} sekarang`}
                  className="h-28 w-28 rounded-[12px] object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="flex h-28 w-28 items-center justify-center rounded-[12px] bg-[var(--surface2)] text-4xl font-semibold text-[var(--dim)]"
                >
                  {name.trim().charAt(0).toUpperCase() || "?"}
                </span>
              )}
            </div>

            {confirmRemove ? (
              <div className="mt-4">
                <p className="text-sm">
                  Hapus foto {name}? Di daftar tampil inisial nama.
                </p>
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRemovePhoto && void run(onRemovePhoto)}
                    aria-label={`Ya, hapus foto ${name}`}
                    className="px-1 text-sm font-semibold text-[var(--danger)] disabled:opacity-50"
                  >
                    {busy ? "Menghapus…" : "Ya, hapus foto"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(false)}
                    className="px-1 text-sm font-medium text-[var(--dim)]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 divide-y divide-[var(--border)]">
                {source && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setView("crop")}
                    className={menuButton}
                  >
                    <Crop className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden />
                    Lanjut potong foto yang dipilih
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => galleryRef.current?.click()}
                  className={menuButton}
                >
                  <ImagePlus className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden />
                  Pilih dari galeri
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => cameraRef.current?.click()}
                  className={menuButton}
                >
                  <Camera className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden />
                  Ambil dari kamera
                </button>
                {currentPhoto && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void recropCurrent()}
                    className={menuButton}
                  >
                    <Crop className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden />
                    Potong ulang foto ini
                  </button>
                )}
                {canRestoreDefault && onRestoreDefault && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void run(onRestoreDefault)}
                    className={menuButton}
                  >
                    <RotateCcw className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden />
                    Kembalikan foto awal
                  </button>
                )}
                {currentPhoto && onRemovePhoto && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRemove(true)}
                    className={`${menuButton} text-[var(--danger)]`}
                  >
                    <Trash2 className="h-5 w-5 shrink-0" aria-hidden />
                    Hapus foto
                  </button>
                )}
              </div>
            )}
            <p className="mt-3 text-[13px] text-[var(--dim)]">
              Foto dipotong persegi, sama seperti thumbnail di daftar.
            </p>
          </div>
        ) : (
          <div className="pb-5">
            <div
              ref={cropRef}
              role="img"
              aria-label="Area potong foto. Geser untuk mengatur posisi, cubit untuk zoom."
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onContextMenu={(e) => e.preventDefault()}
              className="relative mx-auto mt-3 aspect-square w-full max-w-[340px] cursor-grab touch-none select-none overflow-hidden rounded-[12px] bg-[var(--surface2)] active:cursor-grabbing"
            >
              {source && (
                <img
                  src={source.src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                  style={{
                    width: source.naturalWidth * displayScale,
                    height: source.naturalHeight * displayScale,
                    transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg)`,
                  }}
                />
              )}
            </div>
            <p className="mt-2 text-center text-[13px] text-[var(--dim)]">
              Geser foto untuk mengatur posisi, cubit atau slider untuk zoom.
            </p>

            <label className="mt-2 flex items-center gap-3">
              <span className="text-[13px] font-medium text-[var(--dim)]">Zoom</span>
              <input
                type="range"
                aria-label="Zoom foto"
                min={1}
                max={4}
                step={0.01}
                value={zoom}
                onChange={(e) => applyZoom(Number(e.target.value))}
                className="min-w-0 flex-1 accent-[var(--accent)]"
              />
            </label>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <button
                type="button"
                onClick={rotate}
                aria-label="Putar foto 90 derajat"
                className="flex items-center gap-1.5 px-1 text-sm font-medium text-[var(--accent)]"
              >
                <RotateCw className="h-4 w-4" aria-hidden /> Putar 90°
              </button>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                className="flex items-center gap-1.5 px-1 text-sm font-medium text-[var(--accent)]"
              >
                <ImagePlus className="h-4 w-4" aria-hidden /> Ganti foto
              </button>
              <span className="flex-1" />
              <button
                type="button"
                disabled={busy}
                onClick={() => setView("menu")}
                className="px-2 text-sm font-medium text-[var(--dim)] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy || !source}
                onClick={() => void saveCrop()}
                aria-label={`Simpan foto ${name}`}
                className="rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
              >
                {busy ? "Menyimpan…" : "Simpan foto"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="pb-4 text-[13px] font-medium text-[var(--danger)]">
            {error}
          </p>
        )}

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          aria-label="Pilih foto dari galeri"
          className="hidden"
          onChange={onFile}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Ambil foto dari kamera"
          className="hidden"
          onChange={onFile}
        />
      </div>
    </div>
  );
}
