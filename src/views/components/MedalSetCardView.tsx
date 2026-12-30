import { Plus } from "lucide-react";
import { MAX_PIECES, type Character } from "../../models/character.model";
import {
  getMedalIconSrc,
  type MedalCatalogIndex,
  type TagEffectMap,
} from "../../models/medalCatalog.model";
import {
  computeSetTags,
  groupActiveTagEffects,
  resolveSlotCatalogItem,
  type MedalSet,
} from "../../models/medalSet.model";
import { getTagColor, type TagWithCount } from "../../models/tag.model";

interface MedalSetCardViewProps {
  set: MedalSet;
  catalogIndex: MedalCatalogIndex;
  tagEffects: TagEffectMap | null;
  tags: TagWithCount[];
  trackedByMedalKey: Map<string, Character>;
  onOpenEdit: () => void;
}

export function MedalSetCardView({
  set,
  catalogIndex,
  tagEffects,
  tags,
  trackedByMedalKey,
  onOpenEdit,
}: MedalSetCardViewProps) {
  const computed = computeSetTags(set.slots, catalogIndex, tagEffects);
  const groupedEffects = groupActiveTagEffects(computed.allActive);

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] transition-colors hover:border-[var(--border-hover)]">
      <button
        type="button"
        onClick={onOpenEdit}
        aria-label={`Edit set ${set.name}`}
        className="flex w-full cursor-pointer flex-col gap-3.5 p-4 text-left"
      >
        {/* Header Set */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold leading-snug text-[var(--text)] sm:text-[15px]">
              {set.name}
            </h3>
            {set.note && (
              <p className="mt-0.5 line-clamp-2 text-xs text-[var(--dim)]">
                {set.note}
              </p>
            )}
          </div>
          <span className="num shrink-0 rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--dim)]">
            {computed.trio.length} Trio · {computed.pair.length} Pair
          </span>
        </div>

        {/* 3 Slot Medal */}
        <div className="grid grid-cols-3 gap-2">
          {set.slots.map((slot, idx) => {
            if (!slot) {
              return (
                <div
                  key={idx}
                  className="flex min-h-[104px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface2)]/60 px-2 py-2.5 text-center"
                >
                  <Plus className="h-4 w-4 text-[var(--dim)]" aria-hidden />
                  <span className="text-[11px] font-medium text-[var(--dim)]">
                    Slot {idx + 1}
                  </span>
                </div>
              );
            }

            const item = resolveSlotCatalogItem(slot, catalogIndex);
            const displayName = item?.name ?? slot.name;
            const iconSrc = getMedalIconSrc(slot.medalKey);
            const tracked = trackedByMedalKey.get(slot.medalKey);
            const ready = tracked ? tracked.pieces >= MAX_PIECES : false;

            return (
              <div
                key={idx}
                className="relative flex flex-col items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface2)]/70 px-1.5 py-2.5 text-center"
              >
                {item?.event && (
                  <span className="absolute top-1 left-1 rounded bg-[var(--craft-soft)] px-1 py-0.5 text-[10px] font-bold uppercase text-[var(--craft)]">
                    Ev
                  </span>
                )}
                {iconSrc ? (
                  <img
                    src={iconSrc}
                    alt={displayName}
                    width={48}
                    height={48}
                    loading="lazy"
                    className="h-12 w-12 object-contain"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--card)] text-sm font-bold text-[var(--dim)]"
                  >
                    ?
                  </span>
                )}
                <span className="line-clamp-2 w-full text-[11px] font-semibold leading-tight text-[var(--text)]">
                  {displayName}
                </span>
                <span
                  className={`num rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    ready
                      ? "bg-[var(--craft-soft)] text-[var(--craft)]"
                      : tracked
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--card)] text-[var(--dim)]"
                  }`}
                >
                  {ready
                    ? "Siap craft"
                    : tracked
                      ? `${tracked.pieces}/${MAX_PIECES}`
                      : "Belum di-track"}
                </span>
              </div>
            );
          })}
        </div>

        {/* Efek Tag Aktif Ringkas */}
        {groupedEffects.length > 0 ? (
          <div className="space-y-1.5 border-t border-[var(--divider)] pt-3">
            <p className="text-[11px] font-semibold text-[var(--dim)]">
              Efek tag aktif
            </p>
            <div className="flex flex-wrap gap-1.5">
              {groupedEffects.map((fx) => {
                const hasTrio = fx.tags.some((t) => t.tier === "trio");
                return (
                  <span
                    key={fx.key}
                    title={`${fx.detail} (${fx.tags.map((t) => `${t.name} ${t.count}/3`).join(", ")})`}
                    className={`num inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      hasTrio
                        ? "bg-[var(--craft-soft)] text-[var(--craft)]"
                        : "bg-[var(--accent-soft)] text-[var(--accent)]"
                    }`}
                  >
                    <span>{fx.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="border-t border-[var(--divider)] pt-2.5 text-xs text-[var(--dim)]">
            {computed.allActive.length === 0
              ? "Belum ada tag aktif (butuh minimal 2 medal dengan tag sama)."
              : "Ketuk kartu untuk melihat detail tag & trait."}
          </p>
        )}

        {/* Tag Aktif (Trio / Pair) */}
        {computed.allActive.length > 0 && (
          <div className="flex w-full min-w-0 flex-wrap gap-1.5">
            {computed.allActive.slice(0, 6).map((item) => (
              <span
                key={item.tag.id}
                className="num inline-flex max-w-full min-w-0 items-start gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface2)] px-2 py-1 text-[11px] font-medium leading-snug text-[var(--text)]"
              >
                <span
                  className={`shrink-0 ${
                    item.tier === "trio"
                      ? "font-bold text-[var(--craft)]"
                      : "font-bold text-[var(--accent)]"
                  }`}
                >
                  {item.count}/3
                </span>
                <span className="min-w-0 break-words">{item.tag.name}</span>
              </span>
            ))}
            {computed.allActive.length > 6 && (
              <span className="num inline-flex items-center rounded-lg bg-[var(--surface2)] px-2 py-1 text-[11px] font-semibold text-[var(--dim)]">
                +{computed.allActive.length - 6} lagi
              </span>
            )}
          </div>
        )}

        {/* Tag Mandiri */}
        {tags.length > 0 && (
          <div className="flex w-full min-w-0 flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg bg-[var(--surface2)] px-2 py-1 text-[11px] font-semibold leading-snug text-[var(--text)]"
              >
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: getTagColor(tag.color).bg }}
                />
                <span className="min-w-0 break-words">{tag.name}</span>
              </span>
            ))}
          </div>
        )}
      </button>
    </article>
  );
}
