import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Plus, Trash2, X } from "lucide-react";
import type { MedalSetFormValues } from "../../controllers/useMedalSetsController";
import { MAX_PIECES, type Character } from "../../models/character.model";
import {
  getMedalIconSrc,
  type MedalCatalogIndex,
  type TagEffectMap,
} from "../../models/medalCatalog.model";
import {
  computeSetTags,
  createEmptySlots,
  groupActiveTagEffects,
  MAX_SET_NAME_LENGTH,
  MAX_SET_NOTE_LENGTH,
  resolveSlotCatalogItem,
  type MedalSet,
  type MedalSlotRef,
} from "../../models/medalSet.model";
import type { TagWithCount } from "../../models/tag.model";
import { PhotoEditorModalView } from "./PhotoEditorModalView";
import { TagPickerView } from "./TagPickerView";

interface MedalSetFormViewProps {
  formLabel: string;
  submitLabel: string;
  initial?: MedalSet;
  catalogIndex: MedalCatalogIndex;
  tagEffects: TagEffectMap | null;
  tags: TagWithCount[];
  trackedByMedalKey: Map<string, Character>;
  onPickerOpenChange?: (open: boolean) => void;
  onCancel: () => void;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onSubmit: (values: MedalSetFormValues) => void;
}

export function MedalSetFormView({
  formLabel,
  submitLabel,
  initial,
  catalogIndex,
  tagEffects,
  tags,
  trackedByMedalKey,
  onPickerOpenChange,
  onCancel,
  onDelete,
  onDuplicate,
  onSubmit,
}: MedalSetFormViewProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [slots, setSlots] = useState<
    [MedalSlotRef | null, MedalSlotRef | null, MedalSlotRef | null]
  >(() =>
    initial
      ? [
          initial.slots[0] ? { ...initial.slots[0] } : null,
          initial.slots[1] ? { ...initial.slots[1] } : null,
          initial.slots[2] ? { ...initial.slots[2] } : null,
        ]
      : createEmptySlots(),
  );
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    initial?.tagIds ?? [],
  );
  const [pickingSlotIndex, setPickingSlotIndex] = useState<0 | 1 | 2 | null>(
    null,
  );
  const [showInactiveTags, setShowInactiveTags] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nameError, setNameError] = useState("");
  const [error, setError] = useState("");
  const nameErrorId = useId();

  const openPicker = (idx: 0 | 1 | 2 | null) => {
    setPickingSlotIndex(idx);
    onPickerOpenChange?.(idx != null);
  };

  const usedKeysExcludingActive = new Set<string>();
  slots.forEach((slot, idx) => {
    if (slot && idx !== pickingSlotIndex) {
      usedKeysExcludingActive.add(slot.medalKey);
    }
  });

  const computed = computeSetTags(slots, catalogIndex, tagEffects);
  const groupedEffects = groupActiveTagEffects(computed.allActive);

  const filledTraits = slots
    .map((slot, idx) => {
      const item = resolveSlotCatalogItem(slot, catalogIndex);
      if (!slot || !item?.trait) return null;
      return { idx, name: item.name, trait: item.trait };
    })
    .filter((x): x is { idx: number; name: string; trait: string } => x != null);

  return (
    <form
      noValidate
      aria-label={formLabel}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) {
          setNameError("Nama set tidak boleh kosong.");
          return;
        }
        setNameError("");
        setError("");
        try {
          onSubmit({
            name: name.trim(),
            note: note.trim(),
            slots,
            tagIds: selectedTagIds,
          });
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Gagal menyimpan set.",
          );
        }
      }}
    >
      {/* Nama Set */}
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
          Nama set
        </span>
        <input
          aria-label="Nama set medal"
          maxLength={MAX_SET_NAME_LENGTH}
          value={name}
          aria-invalid={nameError !== ""}
          aria-describedby={nameError ? nameErrorId : undefined}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError("");
          }}
          placeholder="cth. Set Kaido SK1 / Triple Boa"
          className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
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

      {/* 3 Slot Medal */}
      <div>
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
          Pilih hingga 3 medal
        </span>
        <div className="grid grid-cols-3 gap-2">
          {([0, 1, 2] as const).map((idx) => {
            const slot = slots[idx];
            const item = resolveSlotCatalogItem(slot, catalogIndex);
            const displayName = item?.name ?? slot?.name ?? "";
            const iconSrc = slot ? getMedalIconSrc(slot.medalKey) : null;
            const tracked = slot ? trackedByMedalKey.get(slot.medalKey) : undefined;
            const ready = tracked ? tracked.pieces >= MAX_PIECES : false;

            if (!slot) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => openPicker(idx)}
                  aria-label={`Pilih medal untuk slot ${idx + 1}`}
                  className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface2)] px-2 py-3 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <Plus className="h-5 w-5 text-[var(--accent)]" aria-hidden />
                  <span className="text-xs font-semibold text-[var(--text)]">
                    Slot {idx + 1}
                  </span>
                  <span className="text-[11px] text-[var(--dim)]">Pilih</span>
                </button>
              );
            }

            return (
              <div
                key={idx}
                className="relative flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface2)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    const next: [
                      MedalSlotRef | null,
                      MedalSlotRef | null,
                      MedalSlotRef | null,
                    ] = [slots[0], slots[1], slots[2]];
                    next[idx] = null;
                    setSlots(next);
                  }}
                  aria-label={`Kosongkan slot ${idx + 1}`}
                  className="absolute top-1 right-1 z-10 flex h-7 w-7 min-h-0 cursor-pointer items-center justify-center rounded-full bg-[var(--card)] text-[var(--dim)] shadow-xs hover:text-[var(--danger)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>

                <button
                  type="button"
                  onClick={() => openPicker(idx)}
                  aria-label={`Ganti medal slot ${idx + 1}: ${displayName}`}
                  className="flex flex-1 cursor-pointer flex-col items-center gap-1.5 px-1.5 pt-3 pb-2.5 text-center"
                >
                  {iconSrc && (
                    <img
                      src={iconSrc}
                      alt={displayName}
                      width={52}
                      height={52}
                      className="h-13 w-13 object-contain"
                    />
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
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preview Efek Tag Aktif (Asli dari OPBR tag-effects.json) */}
      <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface2)]/70 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold text-[var(--text)]">
            Efek tag aktif
          </span>
          <span className="num text-xs font-semibold text-[var(--dim)]">
            {computed.trio.length} Trio · {computed.pair.length} Pair
          </span>
        </div>

        {computed.allActive.length === 0 ? (
          <p className="text-xs text-[var(--dim)]">
            Pilih minimal 2 medal dengan tag yang sama untuk mengaktifkan efek tag.
          </p>
        ) : (
          <div className="space-y-2">
            {groupedEffects.map((fx) => {
              const hasTrio = fx.tags.some((t) => t.tier === "trio");
              return (
                <div
                  key={fx.key}
                  className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        hasTrio
                          ? "bg-[var(--craft-soft)] text-[var(--craft)]"
                          : "bg-[var(--accent-soft)] text-[var(--accent)]"
                      }`}
                    >
                      {fx.label}
                    </span>
                    <div className="flex min-w-0 flex-wrap gap-1">
                      {fx.tags.map((t) => (
                        <span
                          key={t.name}
                          className="num max-w-full min-w-0 break-words rounded-md bg-[var(--surface2)] px-1.5 py-0.5 text-[10px] font-semibold leading-snug text-[var(--dim)]"
                        >
                          {t.name} ({t.count}/3)
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">
                    {fx.detail}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Toggle tag 1/3 belum aktif + info efek jika 2/3 nanti aktif */}
        {computed.single.length > 0 && (
          <div className="border-t border-[var(--border)] pt-2">
            <button
              type="button"
              onClick={() => setShowInactiveTags((v) => !v)}
              aria-expanded={showInactiveTags}
              className="flex min-h-9 cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--dim)] hover:text-[var(--text)]"
            >
              {showInactiveTags ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              )}
              <span>
                {showInactiveTags ? "Sembunyikan" : "Lihat"}{" "}
                {computed.single.length} tag belum aktif (1/3)
              </span>
            </button>

            {showInactiveTags && (
              <div className="mt-2 space-y-1.5">
                {computed.single.map((item) => (
                  <div
                    key={item.tag.id}
                    className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--card)]/60 px-2.5 py-2 text-xs"
                  >
                    <span className="font-semibold text-[var(--text)]">
                      {item.tag.name}
                    </span>
                    <span className="num text-[var(--dim)]"> (1/3)</span>
                    {item.pairDetail && (
                      <p className="mt-0.5 text-[11px] text-[var(--dim)]">
                        2/3: {item.pairDetail}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Trait unik dari medal yang dipasang */}
      {filledTraits.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface2)]/70 p-3.5">
          <span className="block text-[13px] font-bold text-[var(--text)]">
            Trait unik medal
          </span>
          <ul className="space-y-2">
            {filledTraits.map((item) => (
              <li
                key={item.idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-2.5 text-xs"
              >
                <p className="font-semibold text-[var(--text)]">{item.name}</p>
                <p className="mt-0.5 leading-relaxed text-[var(--dim)]">
                  {item.trait}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tag Mandiri (shared dengan Tracking Medal Warna) */}
      <TagPickerView
        tags={tags}
        selectedIds={selectedTagIds}
        onSelectedChange={setSelectedTagIds}
      />

      {/* Catatan opsional */}
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
          Catatan (opsional)
        </span>
        <textarea
          rows={2}
          maxLength={MAX_SET_NOTE_LENGTH}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="cth. Cocok untuk Gear 5 / Runner Flag"
          className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 text-sm placeholder:text-[var(--dim)]"
        />
      </label>

      {error && (
        <p
          role="alert"
          className="text-[13px] font-medium text-[var(--danger)]"
        >
          {error}
        </p>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {onDelete &&
            (confirmDelete ? (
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
            ))}

          {onDuplicate && !confirmDelete && (
            <button
              type="button"
              onClick={onDuplicate}
              className="flex cursor-pointer items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              <Copy className="h-4 w-4" aria-hidden /> Duplikat
            </button>
          )}
        </div>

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

      {/* Picker Modal untuk memilih medal ke Slot 1 / 2 / 3 */}
      {pickingSlotIndex != null && (
        <PhotoEditorModalView
          title={`Pilih Medal · Slot ${pickingSlotIndex + 1}`}
          currentMedalKey={slots[pickingSlotIndex]?.medalKey ?? null}
          addedMedalKeys={usedKeysExcludingActive}
          onClose={() => openPicker(null)}
          onSelectMedalItem={(item) => {
            const next: [
              MedalSlotRef | null,
              MedalSlotRef | null,
              MedalSlotRef | null,
            ] = [slots[0], slots[1], slots[2]];
            next[pickingSlotIndex] = {
              catalogId: item.id,
              medalKey: item.icon,
              name: item.name,
            };
            setSlots(next);
          }}
        />
      )}
    </form>
  );
}
