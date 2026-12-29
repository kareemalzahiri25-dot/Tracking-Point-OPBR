import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { MedalGalleryView } from "./MedalGalleryView";

interface PhotoEditorModalViewProps {
  name: string;
  currentPhoto: string | null;
  currentMedalKey?: string | null;
  isRoundMedal?: boolean;
  canRestoreDefault: boolean;
  onClose: () => void;
  onSavePhoto?: (photoDataUrl: string) => Promise<void> | void;
  onSelectMedal?: (medalKey: string) => Promise<void> | void;
  onRestoreDefault?: () => Promise<void> | void;
  onRemovePhoto?: () => Promise<void> | void;
}

export function PhotoEditorModalView({
  name,
  currentPhoto,
  currentMedalKey,
  canRestoreDefault,
  onClose,
  onSelectMedal,
  onRestoreDefault,
  onRemovePhoto,
}: PhotoEditorModalViewProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef<HTMLButtonElement>(null);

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
        e instanceof Error ? e.message : "Gagal menyimpan foto. Coba lagi.",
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
      aria-label={`Galeri medal ${name}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="pb-safe relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-4 text-[var(--text)] sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="truncate text-[15px] font-semibold">
            Galeri medal · {name}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup galeri medal"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface2)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {onSelectMedal && (
          <MedalGalleryView
            currentMedalKey={currentMedalKey}
            busy={busy}
            onSelectMedal={(key) => void runAction(() => onSelectMedal(key))}
            onClose={onClose}
            onRestoreDefault={
              canRestoreDefault && onRestoreDefault
                ? () => void runAction(onRestoreDefault)
                : undefined
            }
            onRemovePhoto={
              currentPhoto && onRemovePhoto
                ? () => void runAction(onRemovePhoto)
                : undefined
            }
          />
        )}

        {error && (
          <p
            role="alert"
            className="pb-4 text-[13px] font-medium text-[var(--danger)]"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
