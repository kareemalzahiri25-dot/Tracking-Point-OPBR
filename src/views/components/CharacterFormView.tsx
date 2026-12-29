import { useId, useState } from "react";
import { Pencil, X } from "lucide-react";
import {
  getSisaText,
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
  title: string;
  submitLabel: string;
  initial?: Character;
  tags: TagWithCount[];
  initialTagIds?: number[];
  currentPhoto?: string | null;
  onEditPhoto?: () => void;
  onCancel: () => void;
  onSubmit: (values: CharacterFormValues) => void;
}

export function CharacterFormView({
  title,
  submitLabel,
  initial,
  tags,
  initialTagIds,
  currentPhoto,
  onEditPhoto,
  onCancel,
  onSubmit,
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
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const nameErrorId = useId();

  const sisaPreview = getSisaText({
    target: parseNumber(target),
    score: parseNumber(score),
  });

  return (
    <form
      noValidate
      aria-label={title}
      className="mt-3 flex max-w-xl flex-col gap-3 rounded-[14px] bg-[var(--surface)] p-4"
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
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label={`Tutup form ${title}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--dim)]"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
          Nama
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
          className="min-h-11 w-full rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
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

      <div className="grid grid-cols-2 gap-2">
        <NumFieldView label="Target score" value={target} onChange={setTarget} />
        <NumFieldView label="Score" value={score} onChange={setScore} />
      </div>

      {sisaPreview && (
        <p
          className={`num text-[13px] text-[var(--accent)] ${
            sisaPreview === "Target tercapai" ? "font-semibold" : "font-medium"
          }`}
        >
          {sisaPreview}
        </p>
      )}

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
        <span className="mb-1 block text-[13px] font-medium text-[var(--dim)]">
          Foto
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {initial ? (
            currentPhoto ? (
              <img
                src={currentPhoto}
                alt={`Foto ${initial.name}`}
                className="h-[52px] w-[52px] shrink-0 rounded-[10px] object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]"
              >
                {initial.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
            )
          ) : (
            photoDataUrl && (
              <img
                src={photoDataUrl}
                alt="Pratinjau foto baru"
                className="h-[52px] w-[52px] shrink-0 rounded-[10px] object-cover"
              />
            )
          )}

          <button
            type="button"
            onClick={() => (initial ? onEditPhoto?.() : setPhotoEditorOpen(true))}
            aria-label={
              initial ? `Ubah foto ${initial.name}` : "Pilih foto karakter baru"
            }
            className="flex items-center gap-1.5 px-1 text-sm font-semibold text-[var(--accent)]"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            {initial ? "Ubah foto" : photoDataUrl ? "Ubah foto" : "Pilih foto"}
          </button>

          {!initial && photoDataUrl && (
            <button
              type="button"
              onClick={() => setPhotoDataUrl(null)}
              className="px-1 text-sm font-medium text-[var(--danger)]"
            >
              Hapus foto
            </button>
          )}
        </div>

        {!initial && photoEditorOpen && (
          <PhotoEditorModalView
            name={name.trim() || "karakter baru"}
            currentPhoto={photoDataUrl}
            canRestoreDefault={false}
            onClose={() => setPhotoEditorOpen(false)}
            onSavePhoto={(dataUrl) => setPhotoDataUrl(dataUrl)}
            onRemovePhoto={
              photoDataUrl ? () => setPhotoDataUrl(null) : undefined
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

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-2 text-sm font-medium text-[var(--dim)]"
        >
          Batal
        </button>
        <button
          type="submit"
          className="rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)]"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
