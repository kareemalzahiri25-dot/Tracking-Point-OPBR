import { parseNumber } from "../../models/character.model";

interface NumFieldViewProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function NumFieldView({ label, value, onChange }: NumFieldViewProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-[var(--dim)]">
        {label}
      </span>
      <input
        aria-label={label}
        inputMode="numeric"
        pattern="[0-9.]*"
        value={value}
        placeholder="Kosong"
        onChange={(e) => {
          const parsed = parseNumber(e.target.value);
          onChange(parsed == null ? "" : parsed.toLocaleString("id-ID"));
        }}
        className="num min-h-11 w-full rounded-[10px] bg-[var(--surface2)] px-3 py-2.5 text-[15px] placeholder:text-[var(--dim)]"
      />
    </label>
  );
}
