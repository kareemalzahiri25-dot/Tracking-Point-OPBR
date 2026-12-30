import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { MedalCatalogItem } from "../../models/medalCatalog.model";
import { MedalGalleryView } from "./MedalGalleryView";

interface PhotoEditorModalViewProps {
  title?: string;
  name?: string;
  currentMedalKey?: string | null;
  addedMedalKeys?: Set<string>;
  normalOnly?: boolean;
  onClose: () => void;
  onSelectMedalItem: (item: MedalCatalogItem) => Promise<void> | void;
}

export function PhotoEditorModalView({
  title,
  name,
  currentMedalKey,
  addedMedalKeys,
  normalOnly = false,
  onClose,
  onSelectMedalItem,
}: PhotoEditorModalViewProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

  const heading = title ?? (name ? `Ganti medal · ${name}` : "Pilih Medal dari Katalog");

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => trigger?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const runAction = async (fn: () => Promise<void> | void) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal menyimpan medal. Coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[#03122c]/55 backdrop-blur-[4px]"
        onClick={onClose}
      />

      <div className="relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--card)] px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] text-[var(--text)] shadow-2xl sm:rounded-2xl sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-[15px] font-bold">{heading}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup galeri medal"
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface2)] hover:text-[var(--text)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <MedalGalleryView
          currentMedalKey={currentMedalKey}
          addedMedalKeys={addedMedalKeys}
          normalOnly={normalOnly}
          busy={busy}
          onSelectMedalItem={(item) => void runAction(() => onSelectMedalItem(item))}
          onClose={onClose}
        />

        {error && (
          <p
            role="alert"
            className="pb-2 text-[13px] font-medium text-[var(--danger)]"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
