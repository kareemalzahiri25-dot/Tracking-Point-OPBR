import { Check } from "lucide-react";
import { TAG_COLORS, type TagColor } from "../../models/tag.model";

interface ColorPickerViewProps {
  value: TagColor;
  onChange: (color: TagColor) => void;
  label: string;
}

export function ColorPickerView({
  value,
  onChange,
  label,
}: ColorPickerViewProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {TAG_COLORS.map((preset) => (
        <button
          key={preset.key}
          type="button"
          aria-pressed={value === preset.key}
          aria-label={`${label}: ${preset.label}`}
          onClick={() => onChange(preset.key)}
          className={`flex h-11 w-11 items-center justify-center rounded-full ${
            value === preset.key
              ? "outline-2 outline-[var(--text)] outline-offset-2"
              : ""
          }`}
          style={{ backgroundColor: preset.bg, color: preset.fg }}
        >
          {value === preset.key && <Check className="h-4 w-4" aria-hidden />}
        </button>
      ))}
    </div>
  );
}
