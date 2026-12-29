import { MAX_PIECES } from "../../models/character.model";

interface PiecesControlViewProps {
  value: number;
  onChange: (pieces: number) => void;
  label: string;
}

export function PiecesControlView({
  value,
  onChange,
  label,
}: PiecesControlViewProps) {
  const readyToCraft = value >= MAX_PIECES;

  return (
    <div
      className="flex w-[148px] flex-col"
      role="group"
      aria-label={`${label}: ${value} dari ${MAX_PIECES}${readyToCraft ? ", siap craft" : ""}`}
    >
      <div className="flex gap-2">
        {[1, 2, 3].map((step) => {
          const filled = value >= step;
          return (
            <button
              key={step}
              type="button"
              aria-pressed={filled}
              aria-label={`${label} jadi ${step} dari ${MAX_PIECES}`}
              onClick={() => onChange(value === step ? step - 1 : step)}
              className="flex min-h-11 w-11 items-center justify-center px-[3px]"
            >
              <span
                aria-hidden
                className="h-2.5 w-full rounded-full transition-colors duration-150"
                style={{
                  backgroundColor: filled
                    ? readyToCraft
                      ? "var(--craft-fill)"
                      : "var(--accent)"
                    : "transparent",
                  boxShadow: filled
                    ? undefined
                    : "inset 0 0 0 1.5px var(--track)",
                }}
              />
            </button>
          );
        })}
      </div>
      <span
        aria-hidden
        className={`num -mt-1 text-center text-xs leading-tight ${
          readyToCraft
            ? "font-semibold text-[var(--craft)]"
            : "font-medium text-[var(--dim)]"
        }`}
      >
        {readyToCraft ? "Siap craft" : `${value} keping`}
      </span>
    </div>
  );
}
