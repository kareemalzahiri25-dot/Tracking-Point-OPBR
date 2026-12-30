import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalSheetViewProps {
  title: string;
  onClose: () => void;
  disableEscape?: boolean;
  children: ReactNode;
}

export function ModalSheetView({
  title,
  onClose,
  disableEscape = false,
  children,
}: ModalSheetViewProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      trigger?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (disableEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, disableEscape]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[#03122c]/52 backdrop-blur-[4px]"
        onClick={onClose}
      />

      <div className="pb-safe relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] shadow-2xl sm:rounded-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-5 py-2.5">
          <h2 className="truncate text-[15px] font-bold">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface2)] hover:text-[var(--text)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="min-w-0 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
