import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/edi/PageHeader";
import { KPICard } from "@/components/edi/KPICard";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { LockedFeature } from "@/components/edi/LockedFeature";
import { formatNumber } from "@/lib/format";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { Eye, Users, Heart, TrendingUp, Globe, MousePointerClick } from "lucide-react";

const HONEY = "#F5A623";
const NEUTRAL = "#A1A1AA";
const PALETTE = ["#F5A623", "#0A0A0A", "#A1A1AA", "#71717A", "#D4D4D8"];

export default function ClientAnalytics() {
  const { user } = useAuth();
  const perms = user?.package?.permissions || [];
  const [a, setA] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/analytics").then((r) => setA(r.data[0] || null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title="Analytics" /><Skeleton className="h-96" /></>;

  if (!a) {
    return (
      <>
        <PageHeader title="Analytics" />
        <EmptyState title="No analytics yet" description="Data will appear here once enough information has been collected." />
      </>
    );
  }

  return (
    <div>
      <PageHeader title="Analytics" subtitle="How your content and audience are growing." testId="client-analytics-header" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard testId="kpi-an-views" label="Views" value={formatNumber(a.views)} icon={Eye} trend={18} />
        <KPICard testId="kpi-an-reach" label="Reach" value={formatNumber(a.reach)} icon={Users} trend={24} />
        <KPICard testId="kpi-an-engagement" label="Engagement Rate" value={`${a.engagement_rate}%`} icon={Heart} trend={6} />
        <KPICard testId="kpi-an-followers" label="Followers Gained" value={formatNumber(a.followers_gained)} icon={TrendingUp} trend={12} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
        <KPICard label="Impressions" value={formatNumber(a.impressions)} />
        <KPICard label="Profile Visits" value={formatNumber(a.profile_visits)} icon={Globe} />
        <KPICard label="Website Clicks" value={formatNumber(a.website_clicks)} icon={MousePointerClick} />
        <KPICard label="Best Reel" value={formatNumber(a.best_reel?.views || 0)} hint={a.best_reel?.title} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <Card className="lg:col-span-2">
          <CardBody>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold">Weekly trend</h3>
              <span className="text-xs text-[hsl(var(--text-secondary))]">Views vs Reach</span>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={a.trend || []}>
                <defs>
                  <linearGradient id="honey" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={HONEY} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={HONEY} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#F4F4F5" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: NEUTRAL, fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: NEUTRAL, fontSize: 12 }} tickFormatter={(v) => formatNumber(v)} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4E4E7" }} formatter={(v) => formatNumber(v)} />
                <Area type="monotone" dataKey="views" stroke={HONEY} strokeWidth={2} fill="url(#honey)" />
                <Area type="monotone" dataKey="reach" stroke={NEUTRAL} strokeWidth={1.5} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Best performing</h3>
            <div className="rounded-2xl bg-[hsl(var(--bg-secondary))] p-5 mb-3">
              <div className="text-xs text-[hsl(var(--text-secondary))]">Top Reel</div>
              <div className="text-sm font-semibold mt-1">{a.best_reel?.title || "—"}</div>
              <div className="edi-kpi text-2xl mt-2">{formatNumber(a.best_reel?.views || 0)}</div>
              <div className="text-xs text-[hsl(var(--text-secondary))]">views · {a.best_reel?.engagement || 0}% ER</div>
            </div>
            <div className="rounded-2xl bg-[hsl(var(--bg-secondary))] p-5">
              <div className="text-xs text-[hsl(var(--text-secondary))]">Top Post</div>
              <div className="text-sm font-semibold mt-1">{a.best_post?.title || "—"}</div>
              <div className="edi-kpi text-2xl mt-2">{formatNumber(a.best_post?.reach || 0)}</div>
              <div className="text-xs text-[hsl(var(--text-secondary))]">reach</div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Advanced — audience insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <SectionOrLocked allowed={perms.includes("audience_insights")} label="Audience insights">
          <Card>
            <CardBody>
              <h3 className="text-base font-semibold mb-5">Audience by age</h3>
              {a.audience?.age?.length ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={a.audience.age}>
                    <CartesianGrid stroke="#F4F4F5" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="range" tickLine={false} axisLine={false} tick={{ fill: NEUTRAL, fontSize: 12 }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: NEUTRAL, fontSize: 12 }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4E4E7" }} />
                    <Bar dataKey="value" fill={HONEY} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <EmptyState title="No audience data yet" description="Audience demographics will appear once collected." />}
            </CardBody>
          </Card>
        </SectionOrLocked>

        <SectionOrLocked allowed={perms.includes("audience_insights")} label="Top cities">
          <Card>
            <CardBody>
              <h3 className="text-base font-semibold mb-5">Top cities</h3>
              {a.audience?.cities?.length ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={a.audience.cities} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                      {a.audience.cities.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4E4E7" }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <EmptyState title="No city data" description="City breakdown will appear here once collected." />}
            </CardBody>
          </Card>
        </SectionOrLocked>
      </div>

      {/* Video analytics */}
      <div className="mt-6">
        <SectionOrLocked allowed={perms.includes("video_analytics")} label="Video analytics">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-semibold">Video retention</h3>
                <div className="flex items-center gap-5 text-xs text-[hsl(var(--text-secondary))]">
                  <Pill label="Hook rate" value={`${a.video?.hook_rate || 0}%`} />
                  <Pill label="Hold rate" value={`${a.video?.hold_rate || 0}%`} />
                  <Pill label="Completion" value={`${a.video?.completion_rate || 0}%`} />
                </div>
              </div>
              {a.video?.retention?.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={a.video.retention}>
                    <CartesianGrid stroke="#F4F4F5" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="second" tickLine={false} axisLine={false} tick={{ fill: NEUTRAL, fontSize: 12 }} tickFormatter={(v) => `${v}s`} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: NEUTRAL, fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4E4E7" }} />
                    <Line type="monotone" dataKey="value" stroke={HONEY} strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <EmptyState title="No video data yet" description="Once you publish videos, retention will appear here." />}
            </CardBody>
          </Card>
        </SectionOrLocked>
      </div>
    </div>
  );
}

function Pill({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-[hsl(var(--text-tertiary))]">{label}</div>
      <div className="text-sm font-semibold tabular">{value}</div>
    </div>
  );
}

function SectionOrLocked({ allowed, label, children }) {
  if (allowed) return children;
  return <LockedFeature label={label} testId={`locked-${label.toLowerCase().replace(/\s+/g, "-")}`}>{children}</LockedFeature>;
}
