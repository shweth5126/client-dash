import { cn } from "@/lib/utils";

export function Card({ className, hover = true, ...props }) {
  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-[hsl(var(--border))] shadow-card",
        hover && "transition-shadow duration-200 hover:shadow-cardHover",
        className,
      )}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }) {
  return <div className={cn("p-6 sm:p-7", className)} {...props} />;
}

export function CardHeader({ className, ...props }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-6 sm:px-7 pt-6 pb-4 border-b border-[hsl(var(--border-light))]",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }) {
  return (
    <h3
      className={cn("text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}
