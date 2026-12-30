import { MAX_PIECES } from "../../models/character.model";

interface PiecesControlViewProps {
  value: number;
  onChange: (pieces: number) => void;
  label: string;
  compact?: boolean;
  hideStatus?: boolean;
}

export function PiecesControlView({
  value,
  onChange,
  label,
  compact = false,
  hideStatus = false,
}: PiecesControlViewProps) {
  const readyToCraft = value >= MAX_PIECES;

  if (!compact) {
    return (
      <div
        className="w-full"
        role="group"
        aria-label={`${label}: ${value} dari ${MAX_PIECES}${readyToCraft ? ", siap craft" : ""}`}
      >
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((step) => {
            const filled = value >= step;
            return (
              <button
                key={step}
                type="button"
                aria-pressed={filled}
                aria-label={`${label} jadi ${step} dari ${MAX_PIECES}`}
                onClick={() => onChange(value === step ? step - 1 : step)}
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 transition-colors hover:border-[var(--border-hover)]"
              >
                <span
                  aria-hidden
                  className="h-2.5 w-full rounded-full transition-colors duration-150"
                  style={{
                    backgroundColor: filled
                      ? readyToCraft
                        ? "var(--craft-fill)"
                        : "var(--accent)"
                      : "var(--card)",
                    boxShadow: filled
                      ? undefined
                      : "inset 0 0 0 1.5px var(--track)",
                  }}
                />
              </button>
            );
          })}
        </div>

        {!hideStatus && (
          <span
            aria-hidden
            className={`num mt-1.5 block text-right text-[12px] leading-tight ${
              readyToCraft
                ? "font-semibold text-[var(--craft)]"
                : "font-medium text-[var(--dim)]"
            }`}
          >
            {readyToCraft ? "Siap craft" : `${value}/${MAX_PIECES}`}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label={`${label}: ${value} dari ${MAX_PIECES}${readyToCraft ? ", siap craft" : ""}`}
    >
      <div className="flex gap-1">
        {[1, 2, 3].map((step) => {
          const filled = value >= step;
          return (
            <button
              key={step}
              type="button"
              aria-pressed={filled}
              aria-label={`${label} jadi ${step} dari ${MAX_PIECES}`}
              onClick={() => onChange(value === step ? step - 1 : step)}
              className="flex min-h-11 w-8 cursor-pointer items-center justify-center px-[2px] sm:w-10 sm:px-[3px]"
            >
              <span
                aria-hidden
                className="h-2.5 w-full rounded-full transition-colors duration-150"
                style={{
                  backgroundColor: filled
                    ? readyToCraft
                      ? "var(--craft-fill)"
                      : "var(--accent)"
                    : "var(--surface2)",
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
        className={`num min-w-[26px] whitespace-nowrap text-right text-[12px] leading-tight ${
          readyToCraft
            ? "font-semibold text-[var(--craft)]"
            : "font-medium text-[var(--dim)]"
        }`}
      >
        {`${value}/${MAX_PIECES}`}
      </span>
    </div>
  );
}
