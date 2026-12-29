import {
  Camera,
  Crop,
  ImagePlus,
  LayoutGrid,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import { usePhotoEditorController } from "../../controllers/usePhotoEditorController";
import { MedalGalleryView } from "./MedalGalleryView";

interface PhotoEditorModalViewProps {
  name: string;
  currentPhoto: string | null;
  currentMedalKey?: string | null;
  isRoundMedal?: boolean;
  canRestoreDefault: boolean;
  onClose: () => void;
  onSavePhoto: (photoDataUrl: string) => Promise<void> | void;
  onSelectMedal?: (medalKey: string) => Promise<void> | void;
  onRestoreDefault?: () => Promise<void> | void;
  onRemovePhoto?: () => Promise<void> | void;
}

export function PhotoEditorModalView({
  name,
  currentPhoto,
  currentMedalKey,
  isRoundMedal = false,
  canRestoreDefault,
  onClose,
  onSavePhoto,
  onSelectMedal,
  onRestoreDefault,
  onRemovePhoto,
}: PhotoEditorModalViewProps) {
  const editor = usePhotoEditorController({
    currentPhoto,
    onClose,
    onSavePhoto,
  });

  const menuButtonClass =
    "flex w-full items-center gap-3 rounded-[10px] px-2 text-left text-[15px] font-medium hover:bg-[var(--surface2)] disabled:opacity-50";

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit foto ${name}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        className={`pb-safe relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] px-5 pt-4 text-[var(--text)] sm:rounded-2xl ${
          editor.view === "library" ? "max-w-3xl" : "max-w-md"
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="truncate text-[15px] font-semibold">
            {editor.view === "library"
              ? `Galeri medal · ${name}`
              : `Edit foto ${name}`}
          </h2>
          <button
            ref={editor.closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup editor foto"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--surface2)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {editor.view === "menu" && (
          <div className="pb-5">
            <div className="mt-3 flex justify-center">
              {currentPhoto ? (
                <img
                  src={currentPhoto}
                  alt={`Foto ${name} sekarang`}
                  className={`h-28 w-28 rounded-[12px] ${
                    isRoundMedal
                      ? "bg-[var(--surface2)] object-contain p-1"
                      : "object-cover"
                  }`}
                />
              ) : (
                <span
                  aria-hidden
                  className="flex h-28 w-28 items-center justify-center rounded-[12px] bg-[var(--surface2)] text-4xl font-semibold text-[var(--dim)]"
                >
                  {name.trim().charAt(0).toUpperCase() || "?"}
                </span>
              )}
            </div>

            {editor.confirmRemove ? (
              <div className="mt-4">
                <p className="text-sm">
                  Hapus foto {name}? Di daftar tampil inisial nama.
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={() =>
                      onRemovePhoto && void editor.runAction(onRemovePhoto)
                    }
                    aria-label={`Ya, hapus foto ${name}`}
                    className="rounded-full bg-[var(--danger)] px-4 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {editor.busy ? "Menghapus…" : "Ya, hapus foto"}
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.setConfirmRemove(false)}
                    className="px-2 text-sm font-medium text-[var(--dim)]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 divide-y divide-[var(--border)]">
                {editor.source && (
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={() => editor.setView("crop")}
                    className={menuButtonClass}
                  >
                    <Crop
                      className="h-5 w-5 shrink-0 text-[var(--accent)]"
                      aria-hidden
                    />
                    Lanjut potong foto yang dipilih
                  </button>
                )}

                {onSelectMedal && (
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={() => editor.setView("library")}
                    className={menuButtonClass}
                  >
                    <LayoutGrid
                      className="h-5 w-5 shrink-0 text-[var(--accent)]"
                      aria-hidden
                    />
                    Pilih dari galeri medal (723+){" "}
                  </button>
                )}

                <button
                  type="button"
                  disabled={editor.busy}
                  onClick={() => editor.galleryRef.current?.click()}
                  className={menuButtonClass}
                >
                  <ImagePlus
                    className="h-5 w-5 shrink-0 text-[var(--accent)]"
                    aria-hidden
                  />
                  Pilih dari galeri HP/PC
                </button>

                <button
                  type="button"
                  disabled={editor.busy}
                  onClick={() => editor.cameraRef.current?.click()}
                  className={menuButtonClass}
                >
                  <Camera
                    className="h-5 w-5 shrink-0 text-[var(--accent)]"
                    aria-hidden
                  />
                  Ambil dari kamera
                </button>

                {currentPhoto && (
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={() => void editor.recropCurrent()}
                    className={menuButtonClass}
                  >
                    <Crop
                      className="h-5 w-5 shrink-0 text-[var(--accent)]"
                      aria-hidden
                    />
                    Potong ulang foto ini
                  </button>
                )}

                {canRestoreDefault && onRestoreDefault && (
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={() => void editor.runAction(onRestoreDefault)}
                    className={menuButtonClass}
                  >
                    <RotateCcw
                      className="h-5 w-5 shrink-0 text-[var(--accent)]"
                      aria-hidden
                    />
                    Kembalikan foto awal
                  </button>
                )}

                {currentPhoto && onRemovePhoto && (
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={() => editor.setConfirmRemove(true)}
                    className={`${menuButtonClass} text-[var(--danger)]`}
                  >
                    <Trash2 className="h-5 w-5 shrink-0" aria-hidden />
                    Hapus foto
                  </button>
                )}
              </div>
            )}

            <p className="mt-3 text-[13px] text-[var(--dim)]">
              Gambar di galeri medal bisa dipakai ulang untuk karakter lain kapan saja.
            </p>
          </div>
        )}

        {editor.view === "library" && onSelectMedal && (
          <MedalGalleryView
            currentMedalKey={currentMedalKey}
            busy={editor.busy}
            onSelectMedal={(key) =>
              void editor.runAction(() => onSelectMedal(key))
            }
            onBack={() => editor.setView("menu")}
          />
        )}

        {editor.view === "crop" && (
          <div className="pb-5">
            <div
              ref={editor.cropRef}
              role="img"
              aria-label="Area potong foto. Geser untuk mengatur posisi, cubit untuk zoom."
              onPointerDown={editor.onPointerDown}
              onPointerMove={editor.onPointerMove}
              onPointerUp={editor.onPointerEnd}
              onPointerCancel={editor.onPointerEnd}
              onContextMenu={(e) => e.preventDefault()}
              className="relative mx-auto mt-3 aspect-square w-full max-w-[340px] cursor-grab touch-none select-none overflow-hidden rounded-[12px] bg-[var(--surface2)] active:cursor-grabbing"
            >
              {editor.source && (
                <img
                  src={editor.source.src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                  style={{
                    width: editor.source.naturalWidth * editor.displayScale,
                    height: editor.source.naturalHeight * editor.displayScale,
                    transform: `translate(-50%, -50%) translate(${editor.offset.x}px, ${editor.offset.y}px) rotate(${editor.rotation}deg)`,
                  }}
                />
              )}
            </div>

            <p className="mt-2 text-center text-[13px] text-[var(--dim)]">
              Geser foto untuk mengatur posisi, cubit atau slider untuk zoom.
            </p>

            <label className="mt-2 flex items-center gap-3">
              <span className="text-[13px] font-medium text-[var(--dim)]">
                Zoom
              </span>
              <input
                type="range"
                aria-label="Zoom foto"
                min={1}
                max={4}
                step={0.01}
                value={editor.zoom}
                onChange={(e) => editor.applyZoom(Number(e.target.value))}
                className="min-w-0 flex-1 accent-[var(--accent)]"
              />
            </label>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <button
                type="button"
                onClick={editor.rotate}
                aria-label="Putar foto 90 derajat"
                className="flex items-center gap-1.5 px-1 text-sm font-medium text-[var(--accent)]"
              >
                <RotateCw className="h-4 w-4" aria-hidden /> Putar 90°
              </button>
              <button
                type="button"
                onClick={() => editor.galleryRef.current?.click()}
                className="flex items-center gap-1.5 px-1 text-sm font-medium text-[var(--accent)]"
              >
                <ImagePlus className="h-4 w-4" aria-hidden /> Ganti foto
              </button>
              <span className="flex-1" />
              <button
                type="button"
                disabled={editor.busy}
                onClick={() => editor.setView("menu")}
                className="px-2 text-sm font-medium text-[var(--dim)] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={editor.busy || !editor.source}
                onClick={() => void editor.saveCrop()}
                aria-label={`Simpan foto ${name}`}
                className="rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
              >
                {editor.busy ? "Menyimpan…" : "Simpan foto"}
              </button>
            </div>
          </div>
        )}

        {editor.error && (
          <p
            role="alert"
            className="pb-4 text-[13px] font-medium text-[var(--danger)]"
          >
            {editor.error}
          </p>
        )}

        <input
          ref={editor.galleryRef}
          type="file"
          accept="image/*"
          aria-label="Pilih foto dari galeri"
          className="hidden"
          onChange={editor.onFileSelected}
        />
        <input
          ref={editor.cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Ambil foto dari kamera"
          className="hidden"
          onChange={editor.onFileSelected}
        />
      </div>
    </div>
  );
}
