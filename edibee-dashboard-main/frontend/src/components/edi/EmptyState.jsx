import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Inbox,
  title = "No data yet",
  description = "Data will appear here once enough information has been collected.",
  action,
  className,
  testId,
}) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "flex flex-col items-center justify-center text-center px-6 py-16 rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))]",
        className,
      )}
    >
      <div className="w-12 h-12 rounded-full bg-[hsl(var(--bg-tertiary))] flex items-center justify-center text-[hsl(var(--text-secondary))] mb-4">
        <Icon size={20} strokeWidth={1.75} />
      </div>
      <h4 className="text-base font-medium text-foreground mb-1">{title}</h4>
      <p className="text-sm text-[hsl(var(--text-secondary))] max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
