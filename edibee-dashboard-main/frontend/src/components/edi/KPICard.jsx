import { cn } from "@/lib/utils";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

export function KPICard({ label, value, hint, trend, icon: Icon, testId, className }) {
  const trendUp = trend && trend > 0;
  const trendDown = trend && trend < 0;
  return (
    <div
      data-testid={testId}
      className={cn(
        "edi-card edi-card-hover p-6 sm:p-7 flex flex-col gap-5 min-h-[160px]",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="edi-label" data-testid={testId ? `${testId}-label` : undefined}>
          {label}
        </span>
        {Icon && (
          <div className="w-9 h-9 rounded-xl bg-[hsl(var(--bg-tertiary))] flex items-center justify-center text-foreground/70">
            <Icon size={16} strokeWidth={1.75} />
          </div>
        )}
      </div>
      <div className="flex items-end justify-between gap-3 mt-auto">
        <div
          className="edi-kpi text-4xl sm:text-[2.6rem] leading-none text-foreground"
          data-testid={testId ? `${testId}-value` : undefined}
        >
          {value}
        </div>
        {trend !== undefined && trend !== null && (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full",
              trendUp && "text-emerald-700 bg-emerald-50",
              trendDown && "text-red-600 bg-red-50",
              !trendUp && !trendDown && "text-[hsl(var(--text-secondary))] bg-[hsl(var(--bg-tertiary))]",
            )}
          >
            {trendUp && <ArrowUpRight size={12} />}
            {trendDown && <ArrowDownRight size={12} />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-[hsl(var(--text-secondary))]">{hint}</p>}
    </div>
  );
}
