import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";

export default function ClientProjects() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/projects").then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Projects" subtitle="Every project we're delivering for you, tracked end-to-end." testId="client-projects-header" />
      {loading ? <Skeleton className="h-96" /> : items.length === 0 ? (
        <EmptyState title="No projects yet" description="Active projects will appear here once we begin." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((p) => (
            <Card key={p.id} data-testid={`project-${p.id}`}>
              <CardBody>
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-base font-semibold">{p.name}</h3>
                  <StatusBadge status={p.status} />
                </div>
                <div className="text-xs text-[hsl(var(--text-secondary))] mb-5 capitalize">
                  {(p.assigned_team || []).join(" · ")}
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-[hsl(var(--text-secondary))] mb-1.5">
                    <span>Progress</span>
                    <span className="font-medium tabular">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} className="h-1.5" />
                </div>
                <div className="mt-5 pt-5 border-t border-[hsl(var(--border-light))] text-xs text-[hsl(var(--text-secondary))] flex items-center justify-between">
                  <span>Expected completion</span>
                  <span className="font-medium text-foreground">{formatDate(p.expected_completion)}</span>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
