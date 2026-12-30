import { ChevronDown, Layers, Search, X } from "lucide-react";
import type { Character } from "../../models/character.model";
import type {
  MedalCatalogIndex,
  TagEffectMap,
} from "../../models/medalCatalog.model";
import {
  MEDAL_SET_SORT_OPTIONS,
  type MedalSet,
  type MedalSetFilterState,
  type MedalSetSortOption,
} from "../../models/medalSet.model";
import { getTagColor, type TagWithCount } from "../../models/tag.model";
import { MedalSetCardView } from "./MedalSetCardView";

interface MedalSetsPageViewProps {
  sets: MedalSet[];
  totalCount: number;
  completeCount: number;
  incompleteCount: number;
  tagCounts: Map<number, number>;
  tags: TagWithCount[];
  tagsById: Map<number, TagWithCount>;
  catalogIndex: MedalCatalogIndex;
  tagEffects: TagEffectMap | null;
  trackedByMedalKey: Map<string, Character>;
  search: string;
  onSearchChange: (val: string) => void;
  sortBy: MedalSetSortOption;
  onSortChange: (val: MedalSetSortOption) => void;
  activeFilter: MedalSetFilterState;
  onSelectFilter: (filter: MedalSetFilterState) => void;
  onCreateSet: () => void;
  onEditSet: (id: number) => void;
}

function SetFilterChip({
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
      onClick={onClick}
      className={`num min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold ${
        active
          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
          : "border-[var(--border)] bg-[var(--surface2)] text-[var(--dim)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
      }`}
    >
      {label}
    </button>
  );
}

export function MedalSetsPageView({
  sets,
  totalCount,
  completeCount,
  incompleteCount,
  tagCounts,
  tags,
  tagsById,
  catalogIndex,
  tagEffects,
  trackedByMedalKey,
  search,
  onSearchChange,
  sortBy,
  onSortChange,
  activeFilter,
  onSelectFilter,
  onCreateSet,
  onEditSet,
}: MedalSetsPageViewProps) {
  return (
    <>
      {/* Filter Panel */}
      <section
        aria-label="Pencarian, sortir, dan filter set medal"
        className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 sm:p-4"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]"
              aria-hidden
            />
            <input
              aria-label="Cari set medal"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama set, medal, efek, atau tag…"
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] py-2.5 pl-10 pr-11 text-[15px] placeholder:text-[var(--dim)] hover:border-[var(--border-hover)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Hapus pencarian set"
                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--dim)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>

          <div className="relative flex h-11 w-full shrink-0 items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--border-hover)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--accent)] has-[:focus-visible]:outline-offset-2 sm:w-48 sm:text-[13px]">
            <span className="truncate pr-2">
              {`Urut: ${MEDAL_SET_SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? "Terbaru"}`}
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[var(--dim)]"
              aria-hidden
            />
            <select
              aria-label="Urutkan set medal berdasarkan"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as MedalSetSortOption)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {MEDAL_SET_SORT_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-[var(--card)] text-[var(--text)]"
                >
                  Urut: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter set medal"
          className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:px-0 lg:flex-wrap"
        >
          <SetFilterChip
            label={`Semua ${totalCount}`}
            active={activeFilter.kind === "all"}
            onClick={() => onSelectFilter({ kind: "all" })}
          />
          <SetFilterChip
            label={`Lengkap 3/3 ${completeCount}`}
            active={activeFilter.kind === "complete"}
            onClick={() => onSelectFilter({ kind: "complete" })}
          />
          <SetFilterChip
            label={`Belum lengkap ${incompleteCount}`}
            active={activeFilter.kind === "incomplete"}
            onClick={() => onSelectFilter({ kind: "incomplete" })}
          />
          {tags.map((tag) => {
            const preset = getTagColor(tag.color);
            const count = tagCounts.get(tag.id) ?? 0;
            const active =
              activeFilter.kind === "tag" && activeFilter.id === tag.id;
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                aria-label={`Filter set tag ${tag.name}, ${count} set`}
                onClick={() => onSelectFilter({ kind: "tag", id: tag.id })}
                className={`num flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold ${
                  active
                    ? "border-transparent"
                    : "border-[var(--border)] bg-[var(--surface2)] text-[var(--dim)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
                }`}
                style={
                  active
                    ? { backgroundColor: preset.bg, color: preset.fg }
                    : undefined
                }
              >
                <span
                  aria-hidden
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: active ? preset.fg : preset.bg }}
                />
                {tag.name} {count}
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-between px-0.5">
        <p className="num text-xs font-semibold text-[var(--dim)]" aria-live="polite">
          {sets.length === totalCount
            ? `Menampilkan ${totalCount} set`
            : `Menampilkan ${sets.length} dari ${totalCount} set`}
        </p>
      </div>

      {/* Grid Set Medal */}
      <section
        aria-label="Daftar set medal"
        className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:gap-4"
      >
        {sets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-10 text-center xl:col-span-2">
            <Layers
              className="mx-auto mb-3 h-7 w-7 text-[var(--dim)]"
              aria-hidden
            />
            <p className="mx-auto max-w-sm text-sm text-[var(--dim)]">
              {totalCount === 0
                ? "Belum ada set medal tersimpan. Buat set pertama untuk melihat tag & efek yang aktif."
                : "Tidak ada set medal yang cocok dengan filter atau pencarian ini."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {search.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
                >
                  Hapus pencarian
                </button>
              )}
              {activeFilter.kind !== "all" && (
                <button
                  type="button"
                  onClick={() => onSelectFilter({ kind: "all" })}
                  className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
                >
                  Lihat semua
                </button>
              )}
              {totalCount === 0 && (
                <button
                  type="button"
                  onClick={onCreateSet}
                  className="cursor-pointer rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] hover:opacity-90"
                >
                  Buat Set Pertama
                </button>
              )}
            </div>
          </div>
        ) : (
          sets.map((s) => (
            <MedalSetCardView
              key={s.id}
              set={s}
              catalogIndex={catalogIndex}
              tagEffects={tagEffects}
              tags={s.tagIds
                .map((id) => tagsById.get(id))
                .filter((t): t is TagWithCount => t != null)}
              trackedByMedalKey={trackedByMedalKey}
              onOpenEdit={() => onEditSet(s.id)}
            />
          ))
        )}
      </section>
    </>
  );
}
