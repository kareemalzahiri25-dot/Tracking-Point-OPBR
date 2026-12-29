import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import {
  getTagColor,
  MAX_TAG_NAME_LENGTH,
  type NewTagInput,
  type TagColor,
  type TagWithCount,
} from "../../models/tag.model";
import { ColorPickerView } from "./ColorPickerView";

interface TagPickerViewProps {
  tags: TagWithCount[];
  selectedIds: number[];
  onSelectedChange: (ids: number[]) => void;
  pendingNew: NewTagInput[];
  onPendingChange: (tags: NewTagInput[]) => void;
}

export function TagPickerView({
  tags,
  selectedIds,
  onSelectedChange,
  pendingNew,
  onPendingChange,
}: TagPickerViewProps) {
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<TagColor>("biru");
  const [hint, setHint] = useState("");

  const createPending = () => {
    const name = newName.trim();
    if (!name) {
      setHint("Nama tag tidak boleh kosong.");
      return;
    }
    const existing = tags.find(
      (t) => t.name.toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      if (!selectedIds.includes(existing.id)) {
        onSelectedChange([...selectedIds, existing.id]);
      }
      setHint(`Tag ${existing.name} sudah ada, langsung dicentang.`);
      setNewName("");
      return;
    }
    if (pendingNew.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      setHint("Tag itu sudah ada di daftar tag baru di atas.");
      return;
    }
    onPendingChange([...pendingNew, { name, color: newColor }]);
    setNewName("");
    setHint("");
  };

  return (
    <div>
      <span className="mb-1 block text-[13px] font-medium text-[var(--dim)]">
        Tag (boleh lebih dari satu)
      </span>

      {tags.length === 0 && pendingNew.length === 0 && (
        <p className="mb-1 text-[13px] text-[var(--dim)]">Belum ada tag.</p>
      )}

      {(tags.length > 0 || pendingNew.length > 0) && (
        <div className="mb-2 flex flex-wrap gap-2">
          {tags.map((tag) => {
            const preset = getTagColor(tag.color);
            const selected = selectedIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={selected}
                aria-label={`Tag ${tag.name}`}
                onClick={() =>
                  onSelectedChange(
                    selected
                      ? selectedIds.filter((id) => id !== tag.id)
                      : [...selectedIds, tag.id],
                  )
                }
                className={`flex items-center gap-1.5 rounded-full px-3 text-[13px] ${
                  selected
                    ? "font-semibold"
                    : "bg-[var(--surface2)] font-medium text-[var(--dim)]"
                }`}
                style={
                  selected
                    ? { backgroundColor: preset.bg, color: preset.fg }
                    : undefined
                }
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: selected ? preset.fg : preset.bg,
                  }}
                />
                {tag.name}
                {selected && <Check className="h-4 w-4" aria-hidden />}
              </button>
            );
          })}

          {pendingNew.map((tag) => {
            const preset = getTagColor(tag.color);
            return (
              <span
                key={tag.name.toLowerCase()}
                className="flex min-h-11 items-center gap-1 rounded-full pl-3 pr-0 text-[13px] font-semibold"
                style={{ backgroundColor: preset.bg, color: preset.fg }}
              >
                {tag.name} (baru)
                <button
                  type="button"
                  aria-label={`Batalkan tag baru ${tag.name}`}
                  onClick={() =>
                    onPendingChange(
                      pendingNew.filter((item) => item.name !== tag.name),
                    )
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-full"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </span>
            );
          })}
        </div>
      )}

      <div className="flex gap-2">
        <input
          aria-label="Nama tag baru untuk medal ini"
          maxLength={MAX_TAG_NAME_LENGTH}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Buat tag baru…"
          className="min-h-11 min-w-0 flex-1 rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
        />
        <button
          type="button"
          onClick={createPending}
          className="flex shrink-0 items-center gap-1 px-1 text-sm font-semibold text-[var(--accent)]"
        >
          <Plus className="h-4 w-4" aria-hidden /> Buat tag
        </button>
      </div>

      <div className="mt-2">
        <ColorPickerView
          value={newColor}
          onChange={setNewColor}
          label="Warna tag baru untuk medal ini"
        />
      </div>

      {hint && (
        <p
          role="status"
          className="mt-1 text-[13px] font-medium text-[var(--accent)]"
        >
          {hint}
        </p>
      )}
    </div>
  );
}
