import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  TAG_CATEGORY_LABELS,
  filterCatalogMedals,
  getCachedMedalCatalog,
  loadMedalCatalog,
  type MedalCatalog,
  type MedalCatalogItem,
  type MedalKindFilter,
  type MedalTag,
} from "../../models/medalCatalog.model";

const PAGE_SIZE = 60;

interface MedalGalleryViewProps {
  currentMedalKey?: string | null;
  addedMedalKeys?: Set<string>;
  busy: boolean;
  onSelectMedal?: (medalKey: string) => void;
  onSelectMedalItem?: (item: MedalCatalogItem) => void;
  onClose?: () => void;
  onRestoreDefault?: () => void;
  onRemovePhoto?: () => void;
}

export function MedalGalleryView({
  currentMedalKey,
  addedMedalKeys,
  busy,
  onSelectMedal,
  onSelectMedalItem,
  onClose,
  onRestoreDefault,
  onRemovePhoto,
}: MedalGalleryViewProps) {
  const [catalog, setCatalog] = useState<MedalCatalog | null>(() =>
    getCachedMedalCatalog(),
  );
  const [loading, setLoading] = useState(() => !getCachedMedalCatalog());
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<MedalKindFilter>("all");
  const [affectTypeId, setAffectTypeId] = useState<number | null>(null);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [tagPanelOpen, setTagPanelOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number>(1);
  const [tagSearch, setTagSearch] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const fetchCatalog = () => {
    setLoading(true);
    setError(null);
    loadMedalCatalog()
      .then((data) => {
        setCatalog(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Gagal memuat katalog medal.",
        );
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!catalog) {
      fetchCatalog();
    }
  }, []);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [query, kind, affectTypeId, selectedTagIds]);

  const tagsById = useMemo(() => {
    const map = new Map<number, MedalTag>();
    if (catalog) {
      for (const t of catalog.tags) map.set(t.id, t);
    }
    return map;
  }, [catalog]);

  const categories = useMemo(() => {
    if (!catalog) return [];
    const seen = new Set<number>();
    for (const t of catalog.tags) seen.add(t.category);
    return Array.from(seen).sort((a, b) => a - b);
  }, [catalog]);

  const visibleTags = useMemo(() => {
    if (!catalog) return [];
    const tq = tagSearch.trim().toLowerCase();
    return catalog.tags.filter((t) => {
      if (tq) return t.name.toLowerCase().includes(tq);
      return t.category === activeCategory;
    });
  }, [catalog, activeCategory, tagSearch]);

  const filteredCatalog = useMemo(() => {
    if (!catalog) return [];
    return filterCatalogMedals(catalog.medals, catalog.affect_types, {
      query,
      kind,
      affectTypeId,
      tagIds: selectedTagIds,
    });
  }, [catalog, query, kind, affectTypeId, selectedTagIds]);

  const activeFilterCount =
    (kind !== "all" ? 1 : 0) +
    (affectTypeId != null ? 1 : 0) +
    selectedTagIds.length;

  const hasAnyFilter = query.trim().length > 0 || activeFilterCount > 0;

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    );
  };

  const resetFilters = () => {
    setQuery("");
    setKind("all");
    setAffectTypeId(null);
    setSelectedTagIds([]);
    setTagSearch("");
  };

  const kindCounts = useMemo(() => {
    if (!catalog) {
      return { all: 0, normal: 0, event: 0 };
    }
    let eventCount = 0;
    for (const m of catalog.medals) {
      if (m.event) eventCount++;
    }
    return {
      all: catalog.medals.length,
      normal: catalog.medals.length - eventCount,
      event: eventCount,
    };
  }, [catalog]);

  const displayedCatalog = filteredCatalog.slice(0, visibleLimit);
  const remainingCount = filteredCatalog.length - displayedCatalog.length;

  return (
    <div className="pb-5">
      {/* Search Bar */}
      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]"
          aria-hidden
        />
        <input
          aria-label="Cari nama medal, karakter, atau trait"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama medal, karakter, atau trait…"
          className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface2)] py-2 pl-9 pr-10 text-[14px] placeholder:text-[var(--dim)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian medal"
            className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[var(--dim)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      {/* Kind filter pills */}
      <div
        role="tablist"
        aria-label="Jenis medal"
        className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5"
      >
        {(
          [
            { id: "all", label: "Semua", count: kindCounts.all },
            { id: "normal", label: "Normal", count: kindCounts.normal },
            { id: "event", label: "Event", count: kindCounts.event },
          ] as { id: MedalKindFilter; label: string; count: number }[]
        ).map((tab) => {
          const active = kind === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKind(tab.id)}
              className={`inline-flex h-9 min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                  : "border-[var(--border)] bg-[var(--surface2)] text-[var(--text)] hover:border-[var(--border-hover)]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`num text-[11px] ${
                    active ? "opacity-85" : "text-[var(--dim)]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Trait & Tag Filter Controls */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <div className="min-w-[160px] flex-1">
          <select
            aria-label="Filter berdasarkan efek atau trait"
            value={affectTypeId ?? ""}
            onChange={(e) =>
              setAffectTypeId(e.target.value ? Number(e.target.value) : null)
            }
            disabled={!catalog}
            className="min-h-10 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--text)] disabled:opacity-50"
          >
            <option value="">Semua efek / trait</option>
            {catalog?.affect_types.map((aff) => (
              <option key={aff.id} value={aff.id}>
                {aff.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!catalog}
          aria-expanded={tagPanelOpen}
          onClick={() => setTagPanelOpen((v) => !v)}
          className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium disabled:opacity-50 ${
            tagPanelOpen || selectedTagIds.length > 0
              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--border-hover)]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
          <span>Tag</span>
          {selectedTagIds.length > 0 && (
            <span className="num rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[var(--on-accent)]">
              {selectedTagIds.length}
            </span>
          )}
          {tagPanelOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden />
          )}
        </button>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-[10px] px-2.5 text-[13px] font-medium text-[var(--dim)] hover:bg-[var(--surface2)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset
          </button>
        )}
      </div>

      {/* Selected tag pills */}
      {selectedTagIds.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {selectedTagIds.map((tid) => {
            const tag = tagsById.get(tid);
            if (!tag) return null;
            return (
              <button
                key={tid}
                type="button"
                onClick={() => toggleTag(tid)}
                aria-label={`Hapus filter tag ${tag.name}`}
                className="inline-flex min-h-7 items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--on-accent)]"
              >
                <span>{tag.name}</span>
                <X className="h-3 w-3" aria-hidden />
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible Tag Panel */}
      {tagPanelOpen && catalog && (
        <div className="mt-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface2)]/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-[var(--dim)]">
              Filter tag medal (kombinasi AND)
            </p>
            <input
              aria-label="Cari tag medal"
              value={tagSearch}
              onChange={(e) => setTagSearch(e.target.value)}
              placeholder="Cari tag…"
              className="min-h-8 w-36 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[12px] placeholder:text-[var(--dim)] sm:w-44"
            />
          </div>

          {!tagSearch.trim() && (
            <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`min-h-7 shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                      active
                        ? "bg-[var(--text)] text-[var(--bg)]"
                        : "bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)]"
                    }`}
                  >
                    {TAG_CATEGORY_LABELS[cat] ?? `Kategori ${cat}`}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-0.5">
            {visibleTags.length === 0 ? (
              <p className="py-2 text-[12px] text-[var(--dim)]">
                Tag tidak ditemukan.
              </p>
            ) : (
              visibleTags.map((tag) => {
                const active = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag.id)}
                    className={`min-h-7 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--border-hover)]"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Results count */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="num text-[12px] font-medium text-[var(--dim)]" aria-live="polite">
          {loading
            ? "Memuat katalog medal…"
            : error
              ? "Gagal memuat katalog"
              : `Menampilkan ${displayedCatalog.length} dari ${filteredCatalog.length} medal`}
        </p>
      </div>

      {/* Main Content States */}
      {loading ? (
        <div
          aria-busy="true"
          aria-label="Memuat gambar medal"
          className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="flex h-24 animate-pulse flex-col items-center justify-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface2)]/60 p-2"
            >
              <div className="h-12 w-12 rounded-full bg-[var(--border)]/60" />
              <div className="h-2.5 w-14 rounded bg-[var(--border)]/60" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-3 rounded-[12px] border border-[var(--danger)]/40 bg-[var(--surface2)] p-4 text-center"
        >
          <p className="text-[13px] font-medium text-[var(--danger)]">
            {error}
          </p>
          <button
            type="button"
            onClick={fetchCatalog}
            className="mt-3 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)]"
          >
            Coba lagi
          </button>
        </div>
      ) : filteredCatalog.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-[13px] font-medium text-[var(--text)]">
            Tidak ada medal yang cocok dengan filter ini.
          </p>
          <p className="mt-1 text-[12px] text-[var(--dim)]">
            Coba kurangi kombinasi tag atau hapus kata kunci pencarian.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 rounded-full bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)]"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="mt-2 max-h-[54dvh] overflow-y-auto pr-0.5">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {displayedCatalog.map((item) => {
              const selected = currentMedalKey === item.icon;
              const alreadyAdded = !selected && (addedMedalKeys?.has(item.icon) ?? false);
              return (
                <button
                  key={item.icon}
                  type="button"
                  disabled={busy || alreadyAdded}
                  aria-pressed={selected}
                  title={
                    alreadyAdded
                      ? `${item.name} (sudah ada di tracking)`
                      : item.trait
                        ? `${item.name}\n${item.trait}`
                        : item.name
                  }
                  onClick={() => {
                    if (onSelectMedalItem) onSelectMedalItem(item);
                    else onSelectMedal?.(item.icon);
                  }}
                  className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface2)]/60 hover:border-[var(--border-hover)]"
                  }`}
                >
                  {item.event && (
                    <span className="absolute left-1 top-1 rounded bg-[var(--craft-soft)] px-1 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--craft)]">
                      Ev
                    </span>
                  )}
                  <img
                    src={`/medal-assets/medals/${item.icon}.webp`}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    width={64}
                    height={64}
                    className="h-14 w-14 object-contain"
                  />
                  <span className="line-clamp-2 text-[11px] font-medium leading-tight text-[var(--text)]">
                    {item.name}
                  </span>
                  {selected && (
                    <span
                      aria-hidden
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"
                    >
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                  )}
                  {alreadyAdded && (
                    <span className="absolute right-1 top-1 rounded bg-[var(--sidebar)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Ada
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-hover)] hover:bg-[var(--surface2)]"
              >
                Tampilkan {Math.min(PAGE_SIZE, remainingCount)} lagi (sisa{" "}
                {remainingCount})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
        <div className="flex flex-wrap items-center gap-2">
          {onRestoreDefault && (
            <button
              type="button"
              disabled={busy}
              onClick={onRestoreDefault}
              className="px-2 text-[13px] font-medium text-[var(--accent)] hover:opacity-80 disabled:opacity-50"
            >
              Kembalikan awal
            </button>
          )}
          {onRemovePhoto && (
            <button
              type="button"
              disabled={busy}
              onClick={onRemovePhoto}
              className="px-2 text-[13px] font-medium text-[var(--danger)] hover:opacity-80 disabled:opacity-50"
            >
              Hapus foto
            </button>
          )}
          {!onRestoreDefault && !onRemovePhoto && (
            <p className="text-[11px] text-[var(--dim)]">
              Arahkan kursor pada medal untuk melihat efek trait uniknya.
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-3 text-sm font-medium text-[var(--dim)] hover:text-[var(--text)]"
          >
            Tutup
          </button>
        )}
      </div>
    </div>
  );
}
