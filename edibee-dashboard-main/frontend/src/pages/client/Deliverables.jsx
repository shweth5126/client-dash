import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExternalLink, Search, Folder } from "lucide-react";
import { formatDate } from "@/lib/format";

const CATEGORIES = ["reel", "graphic", "story", "video", "photo", "script", "raw"];

export default function ClientDeliverables() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    api.get("/deliverables").then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((d) =>
    (cat === "all" || d.category === cat) &&
    (status === "all" || d.status === status) &&
    (!q || d.title.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div>
      <PageHeader title="Deliverables" subtitle="Everything we've created for you — open directly on Google Drive." testId="client-deliverables-header" />

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 px-3 h-10 rounded-xl bg-white border border-[hsl(var(--border))]">
          <Search size={14} className="text-[hsl(var(--text-secondary))]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search deliverables..." className="flex-1 bg-transparent outline-none text-sm" data-testid="search-deliverables" />
        </div>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-40 rounded-xl" data-testid="filter-deliverable-category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="in_progress">In progress</SelectItem>
            <SelectItem value="review">Review</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? <Skeleton className="h-96" /> : filtered.length === 0 ? (
        <EmptyState title="No deliverables yet" description="Once we publish work, it will appear here." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((d) => (
            <Card key={d.id} className="overflow-hidden" data-testid={`deliverable-${d.id}`}>
              <div className="aspect-video bg-[hsl(var(--bg-tertiary))] flex items-center justify-center">
                <Folder size={28} className="text-[hsl(var(--text-tertiary))]" />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="text-sm font-medium leading-snug">{d.title}</div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="text-xs text-[hsl(var(--text-secondary))] capitalize">{d.category} · {formatDate(d.deliverable_date)}</div>
                {d.drive_link && (
                  <a href={d.drive_link} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-honey hover:underline" data-testid={`open-drive-${d.id}`}>
                    Open in Drive <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
