import { Calendar, Plus, Tags } from "lucide-react";

interface TopbarViewProps {
  title: string;
  managingTags: boolean;
  onOpenTags: () => void;
  onOpenAdd: () => void;
}

const todayFormatted = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
}).format(new Date());

export function TopbarView({
  title,
  managingTags,
  onOpenTags,
  onOpenAdd,
}: TopbarViewProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-2.5 border-b border-[var(--border)] pb-3 sm:gap-3 sm:pb-4">
      <h1 className="min-w-0 truncate text-lg font-bold tracking-tight text-[var(--text)] sm:text-xl lg:text-2xl">
        {title}
      </h1>

      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--text)] xl:flex">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden />
          <span className="num whitespace-nowrap">{todayFormatted}</span>
        </div>

        <button
          type="button"
          onClick={onOpenTags}
          aria-expanded={managingTags}
          aria-label="Atur tag"
          className="flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs font-semibold text-[var(--text)] hover:border-[var(--border-hover)] sm:w-auto sm:px-3.5 sm:text-sm"
        >
          <Tags className="h-4 w-4 shrink-0 text-[var(--dim)]" aria-hidden />
          <span className="hidden sm:inline">Tag</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdd}
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--on-accent)] hover:opacity-90 sm:px-4 sm:text-sm"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden />
          <span>Tambah</span>
        </button>
      </div>
    </header>
  );
}
