import type { FilterState } from "../../models/character.model";

interface EmptyStateViewProps {
  totalCount: number;
  search: string;
  filter: FilterState;
  activeTagName?: string;
  onClearSearch: () => void;
  onResetFilter: () => void;
  onAddCharacter: () => void;
}

export function EmptyStateView({
  totalCount,
  search,
  filter,
  activeTagName,
  onClearSearch,
  onResetFilter,
  onAddCharacter,
}: EmptyStateViewProps) {
  const message =
    totalCount === 0
      ? "Belum ada karakter. Ketuk Tambah untuk mulai mencatat."
      : filter.kind === "tag"
        ? `Belum ada medal dengan tag ${activeTagName ?? ""}. Pasang lewat Edit medal, atau lihat semua.`
        : filter.kind === "untagged"
          ? "Semua medal sudah punya tag."
          : "Tidak ada nama yang cocok dengan pencarian ini.";

  return (
    <div className="py-10 text-center lg:col-span-2">
      <p className="mx-auto max-w-sm text-sm text-[var(--dim)]">{message}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {search.trim() !== "" && (
          <button
            type="button"
            onClick={onClearSearch}
            className="rounded-full bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
          >
            Hapus pencarian
          </button>
        )}
        {filter.kind !== "all" && (
          <button
            type="button"
            onClick={onResetFilter}
            className="rounded-full bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
          >
            Lihat semua
          </button>
        )}
        {totalCount === 0 && (
          <button
            type="button"
            onClick={onAddCharacter}
            className="rounded-full bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--on-accent)]"
          >
            Tambah karakter
          </button>
        )}
      </div>
    </div>
  );
}
