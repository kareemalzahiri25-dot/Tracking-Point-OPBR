import { Check } from "lucide-react";
import { getTagColor, type TagWithCount } from "../../models/tag.model";

interface TagPickerViewProps {
  tags: TagWithCount[];
  selectedIds: number[];
  onSelectedChange: (ids: number[]) => void;
}

export function TagPickerView({
  tags,
  selectedIds,
  onSelectedChange,
}: TagPickerViewProps) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
        Tag mandiri (opsional)
      </span>

      {tags.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 text-[13px] text-[var(--dim)]">
          Belum ada tag mandiri. Buat lewat tombol <strong className="text-[var(--text)]">Tag</strong> di bagian atas.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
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
                className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors ${
                  selected
                    ? "font-semibold"
                    : "border border-[var(--border)] bg-[var(--surface2)] font-medium text-[var(--dim)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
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
        </div>
      )}
    </div>
  );
}
