import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { Pencil } from "lucide-react";
import {
  formatNumber,
  getDisplayPhoto,
  getProgressPercent,
  getSisaText,
  isTargetReached,
  MAX_PIECES,
  type Character,
} from "../../models/character.model";
import type { MedalCatalogItem } from "../../models/medalCatalog.model";
import { getTagColor, type TagWithCount } from "../../models/tag.model";
import { PiecesControlView } from "./PiecesControlView";

interface CharacterCardViewProps {
  character: Character;
  catalogItem?: MedalCatalogItem;
  tags: TagWithCount[];
  dragging: boolean;
  cardRef: (el: HTMLElement | null) => void;
  onCardPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  consumeDidDrag: () => boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onPiecesChange: (pieces: number) => void;
  onChangeMedal: () => void;
  onOpenEdit: () => void;
}

export function CharacterCardView({
  character: c,
  catalogItem,
  tags,
  dragging,
  cardRef,
  onCardPointerDown,
  consumeDidDrag,
  onMoveUp,
  onMoveDown,
  onPiecesChange,
  onChangeMedal,
  onOpenEdit,
}: CharacterCardViewProps) {
  const displayName = catalogItem?.name ?? c.name;
  const photo = getDisplayPhoto(c);
  const sisaText = getSisaText(c);
  const progress = getProgressPercent(c);
  const reached = isTargetReached(c);
  const readyToCraft = c.pieces >= MAX_PIECES;
  const hasScoreOrTarget = c.score != null || c.target != null;

  const photoEl = photo ? (
    <img
      src={photo}
      alt={`Ikon ${displayName}`}
      width={64}
      height={64}
      loading="lazy"
      draggable={false}
      className="h-12 w-12 shrink-0 rounded-[12px] object-contain p-0.5 sm:h-14 sm:w-14"
    />
  ) : (
    <span
      aria-hidden
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface2)] text-base font-semibold text-[var(--dim)] sm:h-14 sm:w-14 sm:text-lg"
    >
      {displayName.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );

  const scoreLine = hasScoreOrTarget
    ? `${formatNumber(c.score)} / ${formatNumber(c.target)}`
    : "Ketuk untuk atur target & skor";

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!e.altKey) return;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      onMoveUp();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onMoveDown();
    }
  };

  return (
    <article
      ref={cardRef}
      onPointerDown={onCardPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`group relative flex select-none flex-col justify-between overflow-hidden rounded-2xl border transition-[transform,box-shadow,border-color,background-color] duration-150 [-webkit-touch-callout:none] ${
        dragging
          ? "z-20 scale-[1.015] cursor-grabbing touch-none border-[var(--accent)] shadow-lg ring-2 ring-[var(--accent)]/25"
          : readyToCraft
            ? "touch-pan-y border-[var(--craft-fill)]"
            : "touch-pan-y border-[var(--border)] hover:border-[var(--border-hover)]"
      }`}
      style={{
        backgroundColor: readyToCraft ? "var(--craft-soft)" : "var(--card)",
        borderLeftWidth: readyToCraft ? "4px" : undefined,
      }}
    >
      <div className="flex items-start gap-3 p-3.5 sm:gap-3.5 sm:p-4">
        <button
          type="button"
          data-no-drag
          onClick={onChangeMedal}
          aria-label={`Ganti medal ${displayName}`}
          className="group/photo relative h-12 w-12 shrink-0 cursor-pointer self-start overflow-hidden rounded-[12px] sm:h-14 sm:w-14"
        >
          {photoEl}
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover/photo:opacity-100 group-focus-visible/photo:opacity-100"
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            if (consumeDidDrag()) {
              e.preventDefault();
              return;
            }
            onOpenEdit();
          }}
          onKeyDown={handleKeyDown}
          aria-label={`Edit ${displayName}. Tahan untuk menggeser urutan.`}
          className="-m-1 flex min-h-14 min-w-0 flex-1 cursor-pointer flex-col items-start justify-center rounded-[10px] p-1 text-left"
        >
          <span className="flex w-full items-start justify-between gap-2">
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="break-words text-sm font-bold leading-snug tracking-[-0.01em] text-[var(--text)] sm:text-[15px]">
                {displayName}
              </span>
              {catalogItem?.event && (
                <span className="shrink-0 rounded bg-[var(--surface2)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--dim)]">
                  Ev
                </span>
              )}
              {readyToCraft && (
                <span className="shrink-0 rounded-full bg-[var(--craft-fill)]/18 px-2 py-0.5 text-[11px] font-bold text-[var(--craft)]">
                  Siap craft
                </span>
              )}
            </span>
            <Pencil
              aria-hidden
              className="mt-0.5 hidden h-3.5 w-3.5 shrink-0 text-[var(--dim)] opacity-0 transition-opacity group-hover:opacity-100 sm:block"
            />
          </span>

          <span
            className={`num mt-0.5 text-[13px] leading-snug ${
              hasScoreOrTarget ? "text-[var(--dim)]" : "text-[var(--dim)]/80"
            }`}
          >
            {scoreLine}
          </span>

          {progress !== null && (
            <div className="mt-2 flex w-full items-center gap-2">
              <div
                aria-hidden
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface2)]"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-200"
                  style={{
                    width: `${progress}%`,
                    backgroundColor: readyToCraft
                      ? "var(--craft-fill)"
                      : "var(--accent)",
                  }}
                />
              </div>
              <span className="num shrink-0 text-[12px] font-semibold text-[var(--dim)]">
                {progress}%
              </span>
            </div>
          )}

          {tags.length > 0 && (
            <span className="mt-2 flex w-full min-w-0 flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex max-w-full min-w-0 items-center gap-1 break-words rounded-lg bg-[var(--surface2)] px-2 py-0.5 text-[12px] font-medium leading-snug text-[var(--text)]"
                >
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: getTagColor(tag.color).bg }}
                  />
                  <span className="min-w-0 break-words">{tag.name}</span>
                </span>
              ))}
            </span>
          )}
        </button>
      </div>

      <div
        className="flex items-center justify-between gap-2 border-t px-3.5 py-0.5 sm:px-4 sm:py-1"
        style={{
          borderColor: readyToCraft
            ? "rgba(217, 119, 6, 0.25)"
            : "var(--divider)",
        }}
      >
        <span
          className={`num min-w-0 truncate text-[12px] font-medium ${
            reached
              ? "font-semibold text-[var(--accent)]"
              : readyToCraft
                ? "font-semibold text-[var(--craft)]"
                : "text-[var(--dim)]"
          }`}
        >
          {sisaText ?? (readyToCraft ? "Siap craft" : "Kepingan")}
        </span>

        <div data-no-drag>
          <PiecesControlView
            value={c.pieces}
            onChange={onPiecesChange}
            label={`Kepingan ${displayName}`}
            compact
          />
        </div>
      </div>
    </article>
  );
}
