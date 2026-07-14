import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { LockedFeature } from "@/components/edi/LockedFeature";
import { ExternalLink, FileText } from "lucide-react";

export default function ClientReports() {
  const { user } = useAuth();
  const allowed = (user?.package?.permissions || []).includes("reports");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);

  useEffect(() => {
    api.get("/reports").then((r) => { setItems(r.data); setActive(r.data[0] || null); }).finally(() => setLoading(false));
  }, []);

  const Inner = () => (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <Card className="lg:col-span-1">
        <CardBody className="!p-3">
          <div className="edi-label px-2 py-2">Months</div>
          {items.length === 0 ? (
            <div className="px-2 text-xs text-[hsl(var(--text-secondary))]">No reports yet.</div>
          ) : (
            <ul className="space-y-1">
              {items.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => setActive(r)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition ${active?.id === r.id ? "bg-foreground text-white" : "hover:bg-[hsl(var(--bg-tertiary))]"}`}
                    data-testid={`report-tab-${r.id}`}
                  >
                    <div className="font-medium">{r.month}</div>
                    <div className={`text-xs ${active?.id === r.id ? "text-white/70" : "text-[hsl(var(--text-secondary))]"} mt-0.5 truncate`}>{r.title}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card className="lg:col-span-3">
        <CardBody>
          {!active ? (
            <EmptyState title="No reports yet" description="Monthly performance reports will appear here." />
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <div className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))]">{active.month}</div>
                  <h2 className="text-2xl font-semibold tracking-tight mt-1">{active.title}</h2>
                </div>
                {active.pdf_link && (
                  <a href={active.pdf_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-foreground text-white text-sm hover:bg-foreground/90" data-testid="open-report-pdf">
                    <FileText size={14} /> Open PDF <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <p className="text-sm text-[hsl(var(--text-secondary))] leading-relaxed">{active.summary}</p>
              <div className="mt-8 space-y-6">
                {(active.sections || []).map((s, i) => (
                  <div key={i} data-testid={`report-section-${i}`}>
                    <h4 className="text-sm font-semibold mb-1.5">{s.heading}</h4>
                    <p className="text-sm text-[hsl(var(--text-secondary))] leading-relaxed">{s.body}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );

  if (loading) return <><PageHeader title="Reports" /><Skeleton className="h-96" /></>;

  return (
    <div>
      <PageHeader title="Reports" subtitle="Monthly performance and growth reports." testId="client-reports-header" />
      {allowed ? <Inner /> : <LockedFeature label="Reports">
        <div className="h-96"><Inner /></div>
      </LockedFeature>}
    </div>
  );
}
