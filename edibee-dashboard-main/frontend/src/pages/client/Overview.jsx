import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/edi/PageHeader";
import { KPICard } from "@/components/edi/KPICard";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Progress } from "@/components/ui/progress";
import { greeting, formatNumber, formatRelativeTime, formatDate } from "@/lib/format";
import {
  Film, Image as ImageIcon, Layers, Camera, Eye, Users, TrendingUp, Heart,
  ArrowUpRight, Activity,
} from "lucide-react";
import { Link } from "react-router-dom";

export default function ClientOverview() {
  const { user } = useAuth();
  const client = user?.client;
  const pkg = user?.package;
  const [data, setData] = useState({ deliverables: [], analytics: null, calendar: [], activities: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!client) return;
    Promise.all([
      api.get("/deliverables").then((r) => r.data),
      api.get("/analytics").then((r) => r.data),
      api.get("/calendar").then((r) => r.data),
      api.get("/activities", { params: { limit: 6 } }).then((r) => r.data),
    ]).then(([d, a, c, ac]) => {
      setData({ deliverables: d, analytics: a[0] || null, calendar: c, activities: ac });
    }).finally(() => setLoading(false));
  }, [client]);

  if (loading) {
    return (
      <>
        <PageHeader title={`${greeting()}, ${client?.owner_name?.split(" ")[0] || ""}.`} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[0,1,2,3].map(i => <Skeleton key={i} className="h-40" />)}
        </div>
      </>
    );
  }

  // Calculate package usage — map feature keys (plural) to category keys (singular)
  const FEATURE_TO_CATEGORY = {
    reels: "reel",
    stories: "story",
    graphics: "graphic",
    shoot_days: "photo", // shoots counted as photo/video deliverables
  };
  const categoryCount = {};
  data.deliverables.forEach((d) => {
    categoryCount[d.category] = (categoryCount[d.category] || 0) + (d.quantity || 1);
  });
  const totalDelivered = data.deliverables.length;
  const features = pkg?.features || [];
  const quantityFeatures = features.filter((f) => f.type === "quantity");
  const totalAllowed = quantityFeatures.reduce((s, f) => s + Number(f.value), 0);
  const progressPct = totalAllowed > 0 ? Math.min(100, Math.round((totalDelivered / totalAllowed) * 100)) : 0;

  const a = data.analytics || {};
  const upcoming = (data.calendar || []).filter((e) => new Date(e.date) >= new Date(new Date().toDateString())).slice(0, 5);

  return (
    <div>
      <PageHeader
        title={`${greeting()}, ${client?.owner_name?.split(" ")[0] || ""}.`}
        subtitle={pkg ? `${pkg.name} package · Renews ${formatDate(client?.renewal_date)}` : "Welcome to your dashboard."}
        testId="client-overview-header"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard testId="kpi-reels" label="Reels Delivered" value={formatNumber(categoryCount.reel || 0)} icon={Film} />
        <KPICard testId="kpi-graphics" label="Graphics Delivered" value={formatNumber(categoryCount.graphic || 0)} icon={ImageIcon} />
        <KPICard testId="kpi-stories" label="Stories Delivered" value={formatNumber(categoryCount.story || 0)} icon={Layers} />
        <KPICard testId="kpi-shoots" label="Shoot Days" value={formatNumber((categoryCount.photo || 0) + (categoryCount.video || 0))} icon={Camera} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
        <KPICard testId="kpi-views" label="Total Views" value={formatNumber(a.views || 0)} icon={Eye} trend={a.views ? 18 : null} />
        <KPICard testId="kpi-reach" label="Reach" value={formatNumber(a.reach || 0)} icon={Users} trend={a.reach ? 24 : null} />
        <KPICard testId="kpi-engagement" label="Engagement Rate" value={a.engagement_rate ? `${a.engagement_rate}%` : "—"} icon={Heart} trend={a.engagement_rate ? 6 : null} />
        <KPICard testId="kpi-followers" label="Followers Gained" value={formatNumber(a.followers_gained || 0)} icon={TrendingUp} trend={a.followers_gained ? 12 : null} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <Card className="lg:col-span-2">
          <CardBody>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold">Monthly progress</h3>
                <p className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">How your package is being used this month</p>
              </div>
              <div className="text-right">
                <div className="edi-kpi text-3xl">{progressPct}%</div>
                <div className="text-xs text-[hsl(var(--text-secondary))]">{totalDelivered} / {totalAllowed} completed</div>
              </div>
            </div>
            <Progress value={progressPct} className="h-2 mb-7" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {quantityFeatures.map((f) => {
                const catKey = FEATURE_TO_CATEGORY[f.key] || f.key;
                let used = categoryCount[catKey] || 0;
                if (f.key === "shoot_days") used = (categoryCount.photo || 0) + (categoryCount.video || 0);
                const allowed = Number(f.value);
                const pct = allowed > 0 ? Math.min(100, Math.round((used / allowed) * 100)) : 0;
                return (
                  <div key={f.key} className="rounded-2xl bg-[hsl(var(--bg-secondary))] p-4" data-testid={`feature-usage-${f.key}`}>
                    <div className="edi-label mb-2">{f.label}</div>
                    <div className="flex items-baseline gap-1">
                      <span className="edi-kpi text-xl">{used}</span>
                      <span className="text-xs text-[hsl(var(--text-secondary))]">/ {allowed}</span>
                    </div>
                    <Progress value={pct} className="h-1 mt-2" />
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Recent activity</h3>
            {data.activities.length === 0 ? (
              <p className="text-sm text-[hsl(var(--text-secondary))]">No activity yet this month.</p>
            ) : (
              <ol className="space-y-4">
                {data.activities.map((act) => (
                  <li key={act.id} className="flex gap-3" data-testid={`overview-activity-${act.id}`}>
                    <div className="w-2 h-2 rounded-full bg-honey mt-2 shrink-0" />
                    <div>
                      <div className="text-sm">{act.action} <span className="text-[hsl(var(--text-secondary))]">· {act.target}</span></div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">{formatRelativeTime(act.created_at)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Upcoming work</h3>
              <Link to="/app/calendar" className="text-xs text-honey hover:underline">View calendar</Link>
            </div>
            {upcoming.length === 0 ? (
              <EmptyState title="Nothing scheduled" description="Upcoming shoots, posts and meetings will appear here." />
            ) : (
              <ul className="divide-y divide-[hsl(var(--border-light))]">
                {upcoming.map((e) => (
                  <li key={e.id} className="py-3 flex items-center justify-between" data-testid={`upcoming-${e.id}`}>
                    <div>
                      <div className="text-sm font-medium">{e.title}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] capitalize">{e.type}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-medium">{formatDate(e.date)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Current package</h3>
            {pkg ? (
              <>
                <div className="flex items-baseline justify-between">
                  <div className="edi-kpi text-3xl">{pkg.name}</div>
                  <span className="text-xs text-[hsl(var(--text-secondary))]">₹{Number(pkg.price).toLocaleString("en-IN")} / month</span>
                </div>
                <p className="text-sm text-[hsl(var(--text-secondary))] mt-3">{pkg.description}</p>
                <div className="mt-5 pt-5 border-t border-[hsl(var(--border-light))] flex items-center justify-between">
                  <span className="text-xs text-[hsl(var(--text-secondary))]">Next renewal</span>
                  <span className="text-sm font-medium">{formatDate(client?.renewal_date)}</span>
                </div>
              </>
            ) : (
              <p className="text-sm text-[hsl(var(--text-secondary))]">No package assigned.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
