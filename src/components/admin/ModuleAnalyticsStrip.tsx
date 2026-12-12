import { cn } from "@/lib/utils";

export interface AnalyticsKpiItem {
  label: string;
  value: string;
  sublabel?: string | undefined;
  highlight?: boolean | undefined;
  sparkline?: number[] | undefined;
}

function MiniSparkline({ data, highlight }: { data: number[]; highlight?: boolean | undefined }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 84;
  const height = 28;
  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={highlight ? "#9A3412" : "#B45309"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function ModuleAnalyticsStrip({ metrics }: { metrics: AnalyticsKpiItem[] }) {
  return (
    <div className="mb-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((m) => (
        <div
          key={m.label}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border p-4 shadow-2xs transition",
            m.highlight
              ? "border-[#9A3412]/30 bg-[#FFF7ED]"
              : "border-[#E7E2DA] bg-white",
          )}
        >
          <div className="min-w-0">
            <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-[#78716C]">
              {m.label}
            </p>
            <p className="mt-1 truncate font-display text-2xl font-bold tabular-nums text-[#1C1917]">
              {m.value}
            </p>
            {m.sublabel && (
              <p className="mt-0.5 truncate text-xs text-[#78716C]">{m.sublabel}</p>
            )}
          </div>
          {m.sparkline && <MiniSparkline data={m.sparkline} highlight={m.highlight} />}
        </div>
      ))}
    </div>
  );
}
