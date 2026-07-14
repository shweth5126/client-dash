import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { KPICard } from "@/components/edi/KPICard";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { formatCurrency, formatNumber, formatDate } from "@/lib/format";
import {
  LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import { Wallet, Eye, MousePointerClick, Target } from "lucide-react";

const HONEY = "#F5A623";

export default function ClientMetaAds() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/meta-ads").then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title="Meta Ads" /><Skeleton className="h-96" /></>;

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Meta Ads" subtitle="Campaigns and performance from Meta Ads Manager." />
        <EmptyState title="No campaigns yet" description="Campaign data will appear here once campaigns are running." />
      </>
    );
  }

  const total = items.reduce(
    (acc, c) => ({
      spend: acc.spend + (c.spend || 0),
      reach: acc.reach + (c.reach || 0),
      results: acc.results + (c.results || 0),
      ctr: acc.ctr + (c.ctr || 0),
    }),
    { spend: 0, reach: 0, results: 0, ctr: 0 }
  );
  const avgCtr = items.length ? (total.ctr / items.length).toFixed(2) : 0;

  return (
    <div>
      <PageHeader title="Meta Ads" subtitle="Campaigns and performance from Meta Ads Manager." testId="client-metaads-header" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard label="Total Spend" value={formatCurrency(total.spend)} icon={Wallet} />
        <KPICard label="Total Reach" value={formatNumber(total.reach)} icon={Eye} />
        <KPICard label="Total Results" value={formatNumber(total.results)} icon={Target} />
        <KPICard label="Avg CTR" value={`${avgCtr}%`} icon={MousePointerClick} />
      </div>

      <div className="grid grid-cols-1 gap-6 mt-8">
        {items.map((c) => (
          <Card key={c.id} data-testid={`metaad-${c.id}`}>
            <CardBody>
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h3 className="text-lg font-semibold">{c.campaign_name}</h3>
                  <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">{formatDate(c.start_date)} – {formatDate(c.end_date)}</div>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <Stat label="Spend" value={formatCurrency(c.spend)} />
                <Stat label="Reach" value={formatNumber(c.reach)} />
                <Stat label="Results" value={formatNumber(c.results)} />
                <Stat label="CTR" value={`${c.ctr}%`} />
                <Stat label="CPM" value={`₹${c.cpm}`} />
                <Stat label="CPC" value={`₹${c.cpc}`} />
              </div>

              {c.retention?.length > 0 && (
                <div className="mt-6 pt-6 border-t border-[hsl(var(--border-light))]">
                  <div className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))] mb-3">Video retention</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={c.retention}>
                      <CartesianGrid stroke="#F4F4F5" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="second" tickLine={false} axisLine={false} tickFormatter={(v) => `${v}s`} tick={{ fontSize: 12, fill: "#A1A1AA" }} />
                      <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: "#A1A1AA" }} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4E4E7" }} />
                      <Line type="monotone" dataKey="value" stroke={HONEY} strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-[hsl(var(--bg-secondary))] p-4">
      <div className="text-[10px] uppercase tracking-widest text-[hsl(var(--text-tertiary))]">{label}</div>
      <div className="edi-kpi text-lg mt-1.5">{value}</div>
    </div>
  );
}
