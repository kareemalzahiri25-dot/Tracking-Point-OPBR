import { Menu, Plus, Tags } from "lucide-react";

interface TopbarViewProps {
  title: string;
  compactTitle: string;
  primaryLabel: string;
  managingTags: boolean;
  onOpenMenu: () => void;
  onOpenTags: () => void;
  onOpenPrimary: () => void;
}

export function TopbarView({
  title,
  compactTitle,
  primaryLabel,
  managingTags,
  onOpenMenu,
  onOpenTags,
  onOpenPrimary,
}: TopbarViewProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-3 sm:gap-3 sm:px-4 lg:px-0 lg:pt-0 lg:pb-4">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu navigasi"
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] hover:border-[var(--border-hover)] lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>

        <h1 className="min-w-0 truncate text-[17px] font-bold tracking-tight text-[var(--text)] sm:text-xl lg:text-2xl">
          <span className="min-[420px]:hidden">{compactTitle}</span>
          <span className="hidden min-[420px]:inline">{title}</span>
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
          onClick={onOpenPrimary}
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--on-accent)] hover:opacity-90 sm:gap-1.5 sm:px-4 sm:text-sm"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden />
          <span>{primaryLabel}</span>
        </button>
      </div>
    </header>
  );
}
