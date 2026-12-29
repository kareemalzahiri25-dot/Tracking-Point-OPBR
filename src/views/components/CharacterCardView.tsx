import type { PointerEvent as ReactPointerEvent } from "react";
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  formatNumber,
  getDisplayPhoto,
  getSisaText,
  type Character,
  type CharacterFormValues,
} from "../../models/character.model";
import { getTagColor, type TagWithCount } from "../../models/tag.model";
import { CharacterFormView } from "./CharacterFormView";
import { PiecesControlView } from "./PiecesControlView";

interface CharacterCardViewProps {
  character: Character;
  tags: TagWithCount[];
  allTags: TagWithCount[];
  sorting: boolean;
  dragging: boolean;
  isFirst: boolean;
  isLast: boolean;
  cardRef: (el: HTMLElement | null) => void;
  onDragStart: (e: ReactPointerEvent<HTMLElement>) => void;
  onDragMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onPiecesChange: (pieces: number) => void;
  onEditPhoto: () => void;
  editing: boolean;
  onToggleEdit: () => void;
  deleting: boolean;
  onToggleDeleteAsk: () => void;
  onDeleteConfirm: () => void;
  onSaveEdit: (values: CharacterFormValues) => void;
}

export function CharacterCardView({
  character: c,
  tags,
  allTags,
  sorting,
  dragging,
  isFirst,
  isLast,
  cardRef,
  onDragStart,
  onDragMove,
  onDragEnd,
  onMoveUp,
  onMoveDown,
  onPiecesChange,
  onEditPhoto,
  editing,
  onToggleEdit,
  deleting,
  onToggleDeleteAsk,
  onDeleteConfirm,
  onSaveEdit,
}: CharacterCardViewProps) {
  const photo = getDisplayPhoto(c);
  const sisaText = getSisaText(c);
  const reached = sisaText === "Target tercapai";

  const photoEl = photo ? (
    <img
      src={photo}
      alt={`Foto ${c.name}`}
      width={450}
      height={450}
      loading="lazy"
      className="h-[52px] w-[52px] shrink-0 rounded-[10px] object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface2)] text-lg font-semibold text-[var(--dim)]"
    >
      {c.name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );

  const scoreText =
    c.score == null && c.target == null
      ? "Belum ada score"
      : `${formatNumber(c.score)} dari ${formatNumber(c.target)}`;

  const infoEl = (
    <span className="block min-w-0">
      <span className="block truncate text-[15px] font-semibold leading-snug tracking-[-0.01em]">
        {c.name}
      </span>
      <span className="num mt-0.5 block truncate text-[13px] text-[var(--dim)]">
        {scoreText}
        {sisaText && (
          <span
            className={
              reached
                ? "font-semibold text-[var(--accent)]"
                : "font-medium text-[var(--accent)]"
            }
          >
            {"  ·  "}
            {sisaText}
          </span>
        )}
      </span>
      {tags.length > 0 && (
        <span className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5">
          {tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1 text-xs text-[var(--dim)]"
            >
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: getTagColor(tag.color).bg }}
              />
              {tag.name}
            </span>
          ))}
        </span>
      )}
    </span>
  );

  return (
    <article
      ref={cardRef}
      className={`border-b border-[var(--border)] py-3 ${
        editing && !sorting ? "lg:col-span-2" : ""
      } ${dragging ? "rounded-[10px] bg-[var(--surface)]" : ""}`}
    >
      <div className="flex items-start gap-3">
        {sorting && (
          <button
            type="button"
            aria-label={`Geser untuk memindahkan ${c.name}`}
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            onContextMenu={(e) => e.preventDefault()}
            className="flex w-11 shrink-0 touch-none select-none items-center justify-center self-stretch text-[var(--dim)] active:text-[var(--accent)]"
          >
            <GripVertical className="h-5 w-5" aria-hidden />
          </button>
        )}

        {sorting ? (
          <>
            {photoEl}
            <div className="min-w-0 flex-1">{infoEl}</div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onEditPhoto}
              aria-label={`Edit foto ${c.name}`}
              className="relative h-[52px] w-[52px] shrink-0 self-start rounded-[10px]"
            >
              {photoEl}
              <span
                aria-hidden
                className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white"
              >
                <Pencil className="h-3 w-3" aria-hidden />
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleEdit}
              aria-expanded={editing}
              aria-label={`Edit ${c.name}`}
              className="min-w-0 flex-1 text-left"
            >
              {infoEl}
            </button>
          </>
        )}

        {!sorting ? (
          <div className="shrink-0 self-center">
            <PiecesControlView
              value={c.pieces}
              onChange={onPiecesChange}
              label={`Kepingan ${c.name}`}
            />
          </div>
        ) : (
          <div className="flex shrink-0 flex-col gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={onMoveUp}
              aria-label={`Naikkan ${c.name}`}
              className="flex min-h-11 shrink-0 items-center gap-0.5 px-1.5 text-[13px] font-medium text-[var(--dim)] disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" aria-hidden /> Naik
            </button>
            <button
              type="button"
              disabled={isLast}
              onClick={onMoveDown}
              aria-label={`Turunkan ${c.name}`}
              className="flex min-h-11 shrink-0 items-center gap-0.5 px-1.5 text-[13px] font-medium text-[var(--dim)] disabled:opacity-30"
            >
              <ChevronDown className="h-4 w-4" aria-hidden /> Turun
            </button>
          </div>
        )}
      </div>

      {editing && !sorting && (
        <>
          <CharacterFormView
            title={`Edit ${c.name}`}
            submitLabel="Simpan"
            initial={c}
            tags={allTags}
            currentPhoto={photo}
            onEditPhoto={onEditPhoto}
            onCancel={onToggleEdit}
            onSubmit={onSaveEdit}
          />
          {deleting ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-[13px]">Hapus {c.name} dari catatan?</p>
              <button
                type="button"
                onClick={onDeleteConfirm}
                aria-label={`Ya, hapus ${c.name}`}
                className="px-1 text-[13px] font-semibold text-[var(--danger)]"
              >
                Ya, hapus
              </button>
              <button
                type="button"
                onClick={onToggleDeleteAsk}
                className="px-1 text-[13px] font-medium text-[var(--dim)]"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onToggleDeleteAsk}
              aria-expanded={deleting}
              aria-label={`Hapus ${c.name}`}
              className="mt-1 flex items-center gap-1 px-1 text-[13px] font-medium text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus medal
            </button>
          )}
        </>
      )}
    </article>
  );
}
