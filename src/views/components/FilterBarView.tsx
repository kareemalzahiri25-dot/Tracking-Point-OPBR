import { ArrowUpDown, ChevronDown, Search, X } from "lucide-react";
import {
  SORT_OPTIONS,
  type FilterState,
  type SortOption,
} from "../../models/character.model";
import { getTagColor, type TagWithCount } from "../../models/tag.model";

interface FilterBarViewProps {
  search: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  sorting: boolean;
  onToggleSorting: () => void;
  totalCount: number;
  readyCount: number;
  pushCount: number;
  reachedCount: number;
  untaggedCount: number;
  tags: TagWithCount[];
  activeFilter: FilterState;
  onSelectFilter: (filter: FilterState) => void;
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

export function FilterBarView({
  search,
  onSearchChange,
  sortBy,
  onSortChange,
  sorting,
  onToggleSorting,
  totalCount,
  readyCount,
  pushCount,
  reachedCount,
  untaggedCount,
  tags,
  activeFilter,
  onSelectFilter,
}: FilterBarViewProps) {
  return (
    <section
      aria-label="Pencarian, sortir, dan filter"
      className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 sm:p-4"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]"
            aria-hidden
          />
          <input
            aria-label="Cari nama, ID, atau tag medal"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama, ID, atau tag medal…"
            className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] py-2.5 pl-10 pr-11 text-[15px] placeholder:text-[var(--dim)] hover:border-[var(--border-hover)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Hapus pencarian"
              className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--dim)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex h-11 min-w-0 flex-1 items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--border-hover)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--accent)] has-[:focus-visible]:outline-offset-2 sm:w-48 sm:flex-none sm:text-[13px]">
            <span className="truncate pr-2">
              {SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label
                ? `Urut: ${SORT_OPTIONS.find((opt) => opt.value === sortBy)!.label}`
                : "Urut: Manual"}
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[var(--dim)]"
              aria-hidden
            />
            <select
              aria-label="Urutkan daftar berdasarkan"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {SORT_OPTIONS.map((opt) => (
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

          <button
            type="button"
            onClick={onToggleSorting}
            aria-pressed={sorting}
            aria-label={sorting ? "Selesai atur urutan" : "Atur urutan manual"}
            className={`flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold sm:text-[13px] ${
              sorting
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--surface2)] text-[var(--dim)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
            }`}
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden />
            <span>{sorting ? "Selesai" : "Geser"}</span>
          </button>
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter status dan tag"
        className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:px-0 lg:flex-wrap"
      >
        <FilterChip
          label={`Semua ${totalCount}`}
          active={activeFilter.kind === "all"}
          onClick={() => onSelectFilter({ kind: "all" })}
        />
        <FilterChip
          label={`Siap craft ${readyCount}`}
          active={activeFilter.kind === "ready"}
          onClick={() => onSelectFilter({ kind: "ready" })}
        />
        <FilterChip
          label={`Sedang push ${pushCount}`}
          active={activeFilter.kind === "push"}
          onClick={() => onSelectFilter({ kind: "push" })}
        />
        <FilterChip
          label={`Target tercapai ${reachedCount}`}
          active={activeFilter.kind === "reached"}
          onClick={() => onSelectFilter({ kind: "reached" })}
        />
        <FilterChip
          label={`Tanpa tag ${untaggedCount}`}
          active={activeFilter.kind === "untagged"}
          onClick={() => onSelectFilter({ kind: "untagged" })}
        />
        {tags.map((tag) => {
          const preset = getTagColor(tag.color);
          const active =
            activeFilter.kind === "tag" && activeFilter.id === tag.id;
          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={active}
              aria-label={`Filter tag ${tag.name}, ${tag.count} medal`}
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
              {tag.name} {tag.count}
            </button>
          );
        })}
      </div>
    </section>
  );
}
