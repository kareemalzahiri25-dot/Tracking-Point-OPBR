import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  getDisplayPhoto,
  getSisaText,
  parseNumber,
  type Character,
  type CharacterFormValues,
} from "../../models/character.model";
import type {
  MedalCatalogItem,
  MedalTag,
} from "../../models/medalCatalog.model";
import type { TagWithCount } from "../../models/tag.model";
import { NumFieldView } from "./NumFieldView";
import { PiecesControlView } from "./PiecesControlView";
import { TagPickerView } from "./TagPickerView";

interface CharacterFormViewProps {
  formLabel: string;
  submitLabel: string;
  character: Character;
  catalogItem?: MedalCatalogItem;
  catalogTagById: Map<number, MedalTag>;
  tags: TagWithCount[];
  onCancel: () => void;
  onDelete: () => void;
  onSubmit: (values: CharacterFormValues) => void;
}

export function CharacterFormView({
  formLabel,
  submitLabel,
  character,
  catalogItem,
  catalogTagById,
  tags,
  onCancel,
  onDelete,
  onSubmit,
}: CharacterFormViewProps) {
  const [target, setTarget] = useState(
    character.target == null ? "" : character.target.toLocaleString("id-ID"),
  );
  const [score, setScore] = useState(
    character.score == null ? "" : character.score.toLocaleString("id-ID"),
  );
  const [pieces, setPieces] = useState(character.pieces);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    character.tagIds,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const displayName = catalogItem?.name ?? character.name;
  const iconSrc = getDisplayPhoto(character);
  const officialTags = catalogItem
    ? catalogItem.tags
        .map((tid) => catalogTagById.get(tid))
        .filter((t): t is MedalTag => t != null)
    : [];

  const sisaPreview = getSisaText({
    target: parseNumber(target),
    score: parseNumber(score),
  });

  return (
    <form
      noValidate
      aria-label={formLabel}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        try {
          onSubmit({
            target: parseNumber(target),
            score: parseNumber(score),
            pieces,
            tagIds: selectedTagIds,
            newTags: [],
          });
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Gagal menyimpan. Coba lagi.",
          );
        }
      }}
    >
      {/* Info resmi medal dari katalog (read-only) */}
      <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface2)] p-3.5">
        <div className="flex items-center gap-3">
          {iconSrc ? (
            <img
              src={iconSrc}
              alt={displayName}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 object-contain"
            />
          ) : (
            <span
              aria-hidden
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-lg font-bold text-[var(--dim)]"
            >
              {displayName.trim().charAt(0).toUpperCase() || "?"}
            </span>
          )}

          <p className="min-w-0 flex-1 text-sm font-bold leading-snug text-[var(--text)]">
            {displayName}
          </p>
        </div>

        {catalogItem?.trait && (
          <p className="border-t border-[var(--border)] pt-2 text-xs leading-relaxed text-[var(--dim)]">
            {catalogItem.trait}
          </p>
        )}

        {officialTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {officialTags.map((t) => (
              <span
                key={t.id}
                className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5 text-[11px] font-medium text-[var(--dim)]"
              >
                {t.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Data tracking milik pengguna */}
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
      />

      {error && (
        <p
          role="alert"
          className="text-[13px] font-medium text-[var(--danger)]"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDelete}
              className="cursor-pointer rounded-full bg-[var(--danger)] px-3.5 text-[13px] font-semibold text-white"
            >
              Ya, hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="cursor-pointer px-2 text-[13px] font-medium text-[var(--dim)]"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex cursor-pointer items-center gap-1 px-1 text-[13px] font-medium text-[var(--danger)]"
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Hapus
          </button>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer px-3 text-sm font-medium text-[var(--dim)]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] hover:opacity-90"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
