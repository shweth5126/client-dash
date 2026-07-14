import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions, testId, className }) {
  return (
    <div
      data-testid={testId}
      className={cn("flex items-start justify-between gap-6 mb-8 fade-in", className)}
    >
      <div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm text-[hsl(var(--text-secondary))] max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
