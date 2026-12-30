import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  getDisplayPhoto,
  getSisaText,
  MAX_PIECES,
  parseNumber,
  type Character,
  type CharacterFormValues,
} from "../../models/character.model";
import type {
  MedalCatalogItem,
  MedalTag,
} from "../../models/medalCatalog.model";
import { NumFieldView } from "./NumFieldView";
import { PiecesControlView } from "./PiecesControlView";

const INITIAL_OFFICIAL_TAG_LIMIT = 4;

interface CharacterFormViewProps {
  formLabel: string;
  submitLabel: string;
  character: Character;
  catalogItem?: MedalCatalogItem;
  catalogTagById: Map<number, MedalTag>;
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
  const [showAllTags, setShowAllTags] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const displayName = catalogItem?.name ?? character.name;
  const iconSrc = getDisplayPhoto(character);
  const officialTags = catalogItem
    ? catalogItem.tags
        .map((tid) => catalogTagById.get(tid))
        .filter((t): t is MedalTag => t != null)
    : [];
  const hasHiddenTags = officialTags.length > INITIAL_OFFICIAL_TAG_LIMIT;
  const visibleOfficialTags =
    showAllTags || !hasHiddenTags
      ? officialTags
      : officialTags.slice(0, INITIAL_OFFICIAL_TAG_LIMIT);
  const hiddenTagCount = officialTags.length - INITIAL_OFFICIAL_TAG_LIMIT;
  const readyToCraft = pieces >= MAX_PIECES;

  const sisaPreview = getSisaText({
    target: parseNumber(target),
    score: parseNumber(score),
  });

  return (
    <form
      noValidate
      aria-label={formLabel}
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        try {
          onSubmit({
            target: parseNumber(target),
            score: parseNumber(score),
            pieces,
            tagIds: character.tagIds,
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
      <div className="min-w-0 space-y-3 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface2)] p-3.5">
        <div className="flex min-w-0 items-center gap-3">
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

          <p className="min-w-0 flex-1 break-words text-sm font-bold leading-snug text-[var(--text)]">
            {displayName}
          </p>
        </div>

        {catalogItem?.trait && (
          <p className="border-t border-[var(--border)] pt-2.5 break-words text-xs leading-relaxed text-[var(--dim)]">
            {catalogItem.trait}
          </p>
        )}

        {officialTags.length > 0 && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {visibleOfficialTags.map((t) => (
              <span
                key={t.id}
                className="max-w-full min-w-0 break-words rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-[11px] font-medium leading-snug text-[var(--dim)]"
              >
                {t.name}
              </span>
            ))}
            {hasHiddenTags && (
              <button
                type="button"
                aria-expanded={showAllTags}
                onClick={() => setShowAllTags((prev) => !prev)}
                className="!min-h-7 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold leading-snug text-[var(--accent)] hover:border-[var(--accent)]"
              >
                {showAllTags ? "Sembunyikan" : `+${hiddenTagCount} lainnya`}
              </button>
            )}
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
            className={`num mt-2 text-[13px] text-[var(--accent)] ${
              sisaPreview === "Target tercapai" ? "font-semibold" : "font-medium"
            }`}
          >
            {sisaPreview}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[var(--dim)]">
            Kepingan (craft perlu 3x)
          </span>
          <span
            className={`num text-[12px] ${
              readyToCraft
                ? "font-semibold text-[var(--craft)]"
                : "font-semibold text-[var(--dim)]"
            }`}
          >
            {readyToCraft ? "Siap craft" : `${pieces}/${MAX_PIECES}`}
          </span>
        </div>
        <PiecesControlView
          value={pieces}
          onChange={setPieces}
          label="Kepingan"
          hideStatus
        />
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
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDelete}
              className="min-h-11 cursor-pointer rounded-full bg-[var(--danger)] px-3.5 text-[13px] font-semibold text-white"
            >
              Ya, hapus
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-11 cursor-pointer px-2 text-[13px] font-medium text-[var(--dim)]"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex min-h-11 cursor-pointer items-center gap-1.5 px-1 text-[13px] font-medium text-[var(--danger)]"
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Hapus
          </button>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 cursor-pointer px-3 text-sm font-medium text-[var(--dim)]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--on-accent)] hover:opacity-90"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
