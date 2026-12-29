import { ArrowUpDown, Plus, Search, Tags, X } from "lucide-react";

interface HeaderViewProps {
  visibleCount: number;
  totalCount: number;
  adding: boolean;
  sorting: boolean;
  managingTags: boolean;
  search: string;
  onToggleAdding: () => void;
  onToggleSorting: () => void;
  onToggleManagingTags: () => void;
  onSearchChange: (value: string) => void;
}

export function HeaderView({
  visibleCount,
  totalCount,
  adding,
  sorting,
  managingTags,
  search,
  onToggleAdding,
  onToggleSorting,
  onToggleManagingTags,
  onSearchChange,
}: HeaderViewProps) {
  return (
    <>
      <div className="flex items-center gap-2 pt-3">
        <h1 className="num mr-auto whitespace-nowrap text-[15px] font-semibold tracking-[-0.01em]">
          Medal warna{" "}
          <span className="font-normal text-[var(--dim)]">
            {visibleCount === totalCount
              ? totalCount
              : `${visibleCount}/${totalCount}`}
          </span>
        </h1>

        <button
          type="button"
          onClick={onToggleAdding}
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
          onClick={onToggleSorting}
          aria-pressed={sorting}
          aria-label={sorting ? "Selesai urutkan" : "Urutkan"}
          className={`flex min-w-11 shrink-0 items-center justify-center gap-1 px-2 text-sm ${
            sorting
              ? "font-semibold text-[var(--accent)]"
              : "font-medium text-[var(--dim)]"
          }`}
        >
          <ArrowUpDown className="h-4 w-4" aria-hidden />
          <span className="hidden min-[430px]:inline">
            {sorting ? "Selesai" : "Urutkan"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleManagingTags}
          aria-expanded={managingTags}
          aria-pressed={managingTags}
          aria-label="Atur tag"
          className={`flex min-w-11 shrink-0 items-center justify-center gap-1 px-2 text-sm ${
            managingTags
              ? "font-semibold text-[var(--accent)]"
              : "font-medium text-[var(--dim)]"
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
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari nama"
          className="min-h-11 w-full rounded-[10px] bg-[var(--surface2)] py-2.5 pl-9 pr-11 text-[15px] placeholder:text-[var(--dim)]"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Hapus pencarian"
            className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[var(--dim)]"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
    </>
  );
}
