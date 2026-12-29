import type {
  CharacterSummary,
  FilterState,
} from "../../models/character.model";

interface SummaryStripViewProps {
  summary: CharacterSummary;
  activeFilter: FilterState;
  onSelectFilter: (filter: FilterState) => void;
}

interface StatItem {
  key: "all" | "ready" | "push" | "reached";
  label: string;
  count: number;
  isCraft?: boolean;
}

export function SummaryStripView({
  summary,
  activeFilter,
  onSelectFilter,
}: SummaryStripViewProps) {
  const items: StatItem[] = [
    { key: "all", label: "Total medal", count: summary.total },
    { key: "ready", label: "Siap craft", count: summary.ready, isCraft: true },
    { key: "push", label: "Sedang push", count: summary.push },
    { key: "reached", label: "Target tercapai", count: summary.reached },
  ];

  return (
    <section
      aria-label="Ringkasan progres medal"
      className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
    >
      {items.map((item) => {
        const active = activeFilter.kind === item.key;
        const craftHighlight = item.isCraft && item.count > 0;

        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelectFilter({ kind: item.key })}
            className="flex min-h-[68px] flex-col items-start justify-between rounded-[14px] border px-3.5 py-2.5 text-left"
            style={{
              backgroundColor: active
                ? item.isCraft
                  ? "var(--craft-soft)"
                  : "var(--accent-soft)"
                : craftHighlight
                  ? "var(--craft-soft)"
                  : "var(--surface)",
              borderColor: active
                ? item.isCraft
                  ? "var(--craft-fill)"
                  : "var(--accent)"
                : craftHighlight
                  ? "var(--craft-fill)"
                  : "var(--border)",
            }}
          >
            <span
              className="num text-[20px] font-bold leading-none tracking-[-0.02em]"
              style={{
                color:
                  item.isCraft && (active || item.count > 0)
                    ? "var(--craft)"
                    : active
                      ? "var(--accent)"
                      : "var(--text)",
              }}
            >
              {item.count}
            </span>
            <span className="mt-1.5 text-[12px] font-medium text-[var(--dim)]">
              {item.label}
            </span>
          </button>
        );
      })}
    </section>
  );
}
