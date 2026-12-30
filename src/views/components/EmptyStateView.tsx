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
  let message = "Tidak ada nama yang cocok dengan pencarian ini.";

  if (totalCount === 0) {
    message =
      "Belum ada medal di daftar tracking. Pilih medal dari katalog untuk mulai mencatat.";
  } else if (filter.kind === "ready") {
    message = "Belum ada medal yang siap craft (3 keping).";
  } else if (filter.kind === "push") {
    message = "Belum ada medal yang sedang di-push.";
  } else if (filter.kind === "reached") {
    message = "Belum ada medal yang mencapai target skor.";
  } else if (filter.kind === "untagged") {
    message = "Semua medal sudah punya tag.";
  } else if (filter.kind === "tag") {
    message = `Belum ada medal dengan tag ${activeTagName ?? ""}. Pasang lewat Edit medal, atau lihat semua.`;
  }

  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-10 text-center xl:col-span-2">
      <p className="mx-auto max-w-sm text-sm text-[var(--dim)]">{message}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {search.trim() !== "" && (
          <button
            type="button"
            onClick={onClearSearch}
            className="rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
          >
            Hapus pencarian
          </button>
        )}
        {filter.kind !== "all" && (
          <button
            type="button"
            onClick={onResetFilter}
            className="rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 text-sm font-semibold text-[var(--accent)]"
          >
            Lihat semua
          </button>
        )}
        {totalCount === 0 && (
          <button
            type="button"
            onClick={onAddCharacter}
            className="cursor-pointer rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] hover:opacity-90"
          >
            Pilih Medal dari Katalog
          </button>
        )}
      </div>
    </div>
  );
}
