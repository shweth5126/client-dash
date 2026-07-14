import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Building2, Sparkles } from "lucide-react";

export default function TeamClients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/clients").then((r) => setClients(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Assigned Clients" subtitle="Clients you're working with." testId="team-clients-header" />
      {loading ? <Skeleton className="h-96" /> : clients.length === 0 ? (
        <EmptyState title="No clients assigned" description="Ask your admin to assign clients to you." />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
                <tr>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Client</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Type</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Owner</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-b border-[hsl(var(--border-light))]" data-testid={`team-client-row-${c.id}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[hsl(var(--bg-tertiary))] flex items-center justify-center">
                          {c.client_type === "creator" ? <Sparkles size={15} /> : <Building2 size={15} />}
                        </div>
                        <div className="text-sm font-medium">{c.business_name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm capitalize">{c.client_type}</td>
                    <td className="px-6 py-4 text-sm">{c.owner_name}</td>
                    <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
