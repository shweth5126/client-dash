import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/edi/PageHeader";
import { KPICard } from "@/components/edi/KPICard";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Users, Folder, CalendarDays } from "lucide-react";
import { formatNumber, formatDate, greeting } from "@/lib/format";

export default function TeamDashboard() {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [calendar, setCalendar] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/clients").then((r) => r.data),
      api.get("/deliverables").then((r) => r.data),
      api.get("/calendar").then((r) => r.data),
    ]).then(([c, d, ca]) => { setClients(c); setDeliverables(d); setCalendar(ca); }).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title={`${greeting()}, ${user?.name}`} /><Skeleton className="h-96" /></>;

  const upcoming = calendar.filter((e) => new Date(e.date) >= new Date(new Date().toDateString())).slice(0, 6);

  return (
    <div>
      <PageHeader title={`${greeting()}, ${user?.name?.split(" ")[0]}.`} subtitle={`Your work across ${clients.length} assigned ${clients.length === 1 ? "client" : "clients"}.`} testId="team-dashboard-header" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <KPICard label="Assigned Clients" value={formatNumber(clients.length)} icon={Users} />
        <KPICard label="Deliverables" value={formatNumber(deliverables.length)} icon={Folder} />
        <KPICard label="Upcoming Work" value={formatNumber(upcoming.length)} icon={CalendarDays} hint="Next events" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Your clients</h3>
            {clients.length === 0 ? (
              <EmptyState title="No assigned clients" description="Your admin will assign clients to you." />
            ) : (
              <div className="divide-y divide-[hsl(var(--border-light))]">
                {clients.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between" data-testid={`team-client-${c.id}`}>
                    <div>
                      <div className="text-sm font-medium">{c.business_name}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))]">{c.client_type} · {c.owner_name}</div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Upcoming work</h3>
            {upcoming.length === 0 ? (
              <EmptyState title="No upcoming events" description="Scheduled work will appear here." />
            ) : (
              <div className="divide-y divide-[hsl(var(--border-light))]">
                {upcoming.map((e) => (
                  <div key={e.id} className="py-3 flex items-center justify-between" data-testid={`team-event-${e.id}`}>
                    <div>
                      <div className="text-sm font-medium">{e.title}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] capitalize">{e.type}</div>
                    </div>
                    <span className="text-xs font-medium">{formatDate(e.date)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
