import { cn } from "@/lib/utils";

const STATUS_COLORS = {
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  overdue: "bg-red-50 text-red-700 border-red-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  in_progress: "bg-blue-50 text-blue-700 border-blue-200",
  review: "bg-purple-50 text-purple-700 border-purple-200",
  planning: "bg-gray-100 text-gray-700 border-gray-200",
  script: "bg-blue-50 text-blue-700 border-blue-200",
  shoot: "bg-amber-50 text-amber-700 border-amber-200",
  editing: "bg-violet-50 text-violet-700 border-violet-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  scheduled: "bg-blue-50 text-blue-700 border-blue-200",
  inactive: "bg-gray-100 text-gray-600 border-gray-200",
};

export function StatusBadge({ status, className }) {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-700 border-gray-200";
  const label = String(status || "—").replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-medium capitalize",
        cls,
        className,
      )}
    >
      {label}
    </span>
  );
}
