import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { KPICard } from "@/components/edi/KPICard";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { EmptyState } from "@/components/edi/EmptyState";
import { Skeleton } from "@/components/edi/Skeleton";
import { formatCurrency, formatNumber, formatRelativeTime, formatDate } from "@/lib/format";
import {
  Users,
  Activity,
  Wallet,
  FileText,
  Camera,
  Package as PackageIcon,
  TrendingUp,
  Receipt,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [clients, setClients] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/stats/admin").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
      api.get("/activities", { params: { limit: 8 } }).then((r) => r.data),
    ])
      .then(([s, c, a]) => {
        setStats(s);
        setClients(c);
        setActivities(a);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <>
        <PageHeader title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}.`} subtitle="Here's how the agency is doing today." />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40" />)}
        </div>
      </>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}.`}
        subtitle="A clean overview of clients, deliverables, revenue and what's moving today."
        testId="admin-dashboard-header"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard testId="kpi-total-clients" label="Total Clients" value={formatNumber(stats?.total_clients || 0)} icon={Users} hint={`${stats?.active_clients || 0} active`} />
        <KPICard testId="kpi-monthly-revenue" label="Monthly Revenue" value={formatCurrency(stats?.monthly_revenue || 0)} icon={Wallet} hint="Paid this month" />
        <KPICard testId="kpi-pending-amount" label="Pending Payments" value={formatCurrency(stats?.pending_amount || 0)} icon={Receipt} hint={`${stats?.pending_invoices || 0} invoices`} />
        <KPICard testId="kpi-projects" label="Projects Running" value={formatNumber(stats?.projects_running || 0)} icon={Activity} hint="In progress" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
        <KPICard testId="kpi-deliverables-today" label="Today's Deliverables" value={formatNumber(stats?.todays_deliverables || 0)} icon={FileText} />
        <KPICard testId="kpi-upcoming-shoots" label="Upcoming Shoots" value={formatNumber(stats?.upcoming_shoots || 0)} icon={Camera} hint="Next 7 days" />
        <KPICard testId="kpi-overdue" label="Overdue Invoices" value={formatNumber(stats?.overdue_invoices || 0)} icon={TrendingUp} />
        <KPICard testId="kpi-inactive" label="Inactive Clients" value={formatNumber(stats?.inactive_clients || 0)} icon={PackageIcon} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <Card className="lg:col-span-2">
          <CardBody>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold">Recent clients</h3>
              <a href="/admin/clients" className="text-xs text-honey hover:underline" data-testid="see-all-clients">View all</a>
            </div>
            {clients.length === 0 ? (
              <EmptyState title="No clients yet" description="Create your first client to get started." />
            ) : (
              <div className="divide-y divide-[hsl(var(--border-light))]">
                {clients.slice(0, 6).map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-3" data-testid={`client-row-${c.id}`}>
                    <div>
                      <div className="text-sm font-medium">{c.business_name}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">{c.owner_name} · {c.client_type}</div>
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
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold">Recent activity</h3>
            </div>
            {activities.length === 0 ? (
              <EmptyState title="No activity yet" description="Activity will appear here as work happens." />
            ) : (
              <ol className="space-y-4">
                {activities.map((a) => (
                  <li key={a.id} className="flex gap-3" data-testid={`activity-${a.id}`}>
                    <div className="w-2 h-2 rounded-full bg-honey mt-2 shrink-0" />
                    <div>
                      <div className="text-sm">
                        <span className="font-medium">{a.action}</span>
                        <span className="text-[hsl(var(--text-secondary))]"> · {a.target}</span>
                      </div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">
                        {formatRelativeTime(a.created_at)}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
