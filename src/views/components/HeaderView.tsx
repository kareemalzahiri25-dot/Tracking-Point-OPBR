import { Moon, Plus, Sun, Tags } from "lucide-react";
import type { ThemeMode } from "../../models/theme.model";

interface HeaderViewProps {
  theme: ThemeMode;
  managingTags: boolean;
  onToggleTheme: () => void;
  onOpenTags: () => void;
  onOpenAdd: () => void;
}

export function HeaderView({
  theme,
  managingTags,
  onToggleTheme,
  onOpenTags,
  onOpenAdd,
}: HeaderViewProps) {
  return (
    <header className="pt-safe sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-xl items-center gap-1.5 px-4 py-2 sm:max-w-2xl sm:gap-2 sm:px-6 lg:max-w-5xl lg:px-8">
        <div className="mr-auto flex min-w-0 items-center gap-2">
          <img
            src="/icon.webp"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-[8px] border border-[var(--border)] object-cover"
          />
          <h1 className="whitespace-nowrap text-[15px] font-semibold leading-tight tracking-[-0.01em] sm:text-[18px]">
            <span className="min-[420px]:hidden">Medal OPBR</span>
            <span className="hidden min-[420px]:inline">Medal Warna OPBR</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"
          }
          title={theme === "dark" ? "Mode terang" : "Mode gelap"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface2)] hover:text-[var(--text)]"
        >
          {theme === "dark" ? (
            <Sun className="h-[18px] w-[18px]" aria-hidden />
          ) : (
            <Moon className="h-[18px] w-[18px]" aria-hidden />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenTags}
          aria-expanded={managingTags}
          aria-label="Atur tag"
          className="flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-sm font-medium text-[var(--text)] hover:border-[var(--border-hover)] sm:w-auto sm:px-3"
        >
          <Tags className="h-4 w-4 text-[var(--dim)]" aria-hidden />
          <span className="hidden sm:inline">Tag</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdd}
          className="flex h-11 shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--on-accent)] hover:opacity-90 sm:px-3.5"
        >
          <Plus className="h-4 w-4" aria-hidden />
          <span>Tambah</span>
        </button>
      </div>
    </header>
  );
}
