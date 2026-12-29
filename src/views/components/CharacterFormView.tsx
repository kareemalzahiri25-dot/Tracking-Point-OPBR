import { useId, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { getMedalSrc } from "../../assets/medals/library";
import {
  getSisaText,
  isRoundMedalDisplay,
  MAX_CHARACTER_NAME_LENGTH,
  parseNumber,
  type Character,
  type CharacterFormValues,
} from "../../models/character.model";
import type { NewTagInput, TagWithCount } from "../../models/tag.model";
import { NumFieldView } from "./NumFieldView";
import { PhotoEditorModalView } from "./PhotoEditorModalView";
import { PiecesControlView } from "./PiecesControlView";
import { TagPickerView } from "./TagPickerView";

interface CharacterFormViewProps {
  formLabel: string;
  submitLabel: string;
  initial?: Character;
  tags: TagWithCount[];
  initialTagIds?: number[];
  currentPhoto?: string | null;
  onEditPhoto?: () => void;
  onCancel: () => void;
  onDelete?: () => void;
  onSubmit: (values: CharacterFormValues) => void;
  onPhotoEditorOpenChange?: (open: boolean) => void;
}

export function CharacterFormView({
  formLabel,
  submitLabel,
  initial,
  tags,
  initialTagIds,
  currentPhoto,
  onEditPhoto,
  onCancel,
  onDelete,
  onSubmit,
  onPhotoEditorOpenChange,
}: CharacterFormViewProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [target, setTarget] = useState(
    initial?.target == null ? "" : initial.target.toLocaleString("id-ID"),
  );
  const [score, setScore] = useState(
    initial?.score == null ? "" : initial.score.toLocaleString("id-ID"),
  );
  const [pieces, setPieces] = useState(initial?.pieces ?? 0);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    initial?.tagIds ?? initialTagIds ?? [],
  );
  const [pendingNewTags, setPendingNewTags] = useState<NewTagInput[]>([]);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [medalKey, setMedalKey] = useState<string | null>(null);
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const nameErrorId = useId();

  const sisaPreview = getSisaText({
    target: parseNumber(target),
    score: parseNumber(score),
  });

  const setInnerPhotoEditor = (open: boolean) => {
    setPhotoEditorOpen(open);
    onPhotoEditorOpenChange?.(open);
  };

  const newCharPreview = photoDataUrl ?? getMedalSrc(medalKey);
  const newCharIsRoundMedal = !photoDataUrl && medalKey != null;

  return (
    <form
      noValidate
      aria-label={formLabel}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) {
          setNameError("Nama tidak boleh kosong.");
          return;
        }
        setNameError("");
        setError("");
        try {
          onSubmit({
            name: name.trim(),
            target: parseNumber(target),
            score: parseNumber(score),
            pieces,
            photoDataUrl: initial ? null : photoDataUrl,
            medalKey: initial ? null : medalKey,
            tagIds: selectedTagIds,
            newTags: pendingNewTags,
          });
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi.",
          );
        }
      }}
    >
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
          Nama karakter
        </span>
        <input
          aria-label="Nama karakter"
          maxLength={MAX_CHARACTER_NAME_LENGTH}
          value={name}
          aria-invalid={nameError !== ""}
          aria-describedby={nameError ? nameErrorId : undefined}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError("");
          }}
          placeholder="cth. Gunko"
          className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
        />
        {nameError && (
          <span
            id={nameErrorId}
            role="alert"
            className="mt-1.5 block text-[13px] font-medium text-[var(--danger)]"
          >
            {nameError}
          </span>
        )}
      </label>

      <div>
        <div className="grid grid-cols-2 gap-3">
          <NumFieldView label="Target score" value={target} onChange={setTarget} />
          <NumFieldView label="Score saat ini" value={score} onChange={setScore} />
        </div>
        {sisaPreview && (
          <p
            className={`num mt-1.5 text-[13px] text-[var(--accent)] ${
              sisaPreview === "Target tercapai" ? "font-semibold" : "font-medium"
            }`}
          >
            {sisaPreview}
          </p>
        )}
      </div>

      <div>
        <span className="mb-1 block text-[13px] font-medium text-[var(--dim)]">
          Kepingan (craft perlu 3x)
        </span>
        <PiecesControlView
          value={pieces}
          onChange={setPieces}
          label="Kepingan"
        />
      </div>

      <TagPickerView
        tags={tags}
        selectedIds={selectedTagIds}
        onSelectedChange={setSelectedTagIds}
        pendingNew={pendingNewTags}
        onPendingChange={setPendingNewTags}
      />

      <div>
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
          Foto
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {initial ? (
            currentPhoto ? (
              <img
                src={currentPhoto}
                alt={`Foto ${initial.name}`}
                className={`h-14 w-14 shrink-0 rounded-[12px] ${
                  isRoundMedalDisplay(initial)
                    ? "bg-[var(--surface2)] object-contain p-0.5"
                    : "border border-[var(--border)] object-cover"
                }`}
              />
            ) : (
              <span
                aria-hidden
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]"
              >
                {initial.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
            )
          ) : (
            newCharPreview && (
              <img
                src={newCharPreview}
                alt="Pratinjau foto baru"
                className={`h-14 w-14 shrink-0 rounded-[12px] ${
                  newCharIsRoundMedal
                    ? "bg-[var(--surface2)] object-contain p-0.5"
                    : "border border-[var(--border)] object-cover"
                }`}
              />
            )
          )}

          <button
            type="button"
            onClick={() => (initial ? onEditPhoto?.() : setInnerPhotoEditor(true))}
            aria-label={
              initial ? `Ubah foto ${initial.name}` : "Pilih foto karakter baru"
            }
            className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface2)] px-3 text-sm font-semibold text-[var(--accent)] hover:border-[var(--border-hover)]"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            {initial ? "Ubah foto" : newCharPreview ? "Ubah foto" : "Pilih foto"}
          </button>

          {!initial && newCharPreview && (
            <button
              type="button"
              onClick={() => {
                setPhotoDataUrl(null);
                setMedalKey(null);
              }}
              className="px-2 text-sm font-medium text-[var(--danger)]"
            >
              Hapus foto
            </button>
          )}
        </div>

        {!initial && photoEditorOpen && (
          <PhotoEditorModalView
            name={name.trim() || "karakter baru"}
            currentPhoto={newCharPreview}
            currentMedalKey={medalKey}
            isRoundMedal={newCharIsRoundMedal}
            canRestoreDefault={false}
            onClose={() => setInnerPhotoEditor(false)}
            onSavePhoto={(dataUrl) => {
              setPhotoDataUrl(dataUrl);
              setMedalKey(null);
            }}
            onSelectMedal={(key) => {
              setMedalKey(key);
              setPhotoDataUrl(null);
            }}
            onRemovePhoto={
              newCharPreview
                ? () => {
                    setPhotoDataUrl(null);
                    setMedalKey(null);
                  }
                : undefined
            }
          />
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="text-[13px] font-medium text-[var(--danger)]"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        {onDelete ? (
          confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDelete}
                className="rounded-full bg-[var(--danger)] px-3.5 text-[13px] font-semibold text-white"
              >
                Ya, hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 text-[13px] font-medium text-[var(--dim)]"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1 px-1 text-[13px] font-medium text-[var(--danger)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Hapus
            </button>
          )
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 text-sm font-medium text-[var(--dim)]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] hover:opacity-90"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
