import { useEffect, useState, useMemo } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Save, RotateCcw } from "lucide-react";

const EMPTY = {
  views: 0, reach: 0, impressions: 0, followers_gained: 0,
  engagement_rate: 0, profile_visits: 0, website_clicks: 0,
  best_reel: { title: "", views: 0, engagement: 0 },
  best_post: { title: "", reach: 0 },
  trend: [], audience: {}, video: {},
};

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default function AdminAnalytics() {
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [advancedJson, setAdvancedJson] = useState("{}");
  const [jsonError, setJsonError] = useState("");

  useEffect(() => {
    api.get("/clients").then((r) => {
      setClients(r.data);
      if (r.data.length > 0 && !clientId) setClientId(r.data[0].id);
    }).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAnalytics = async () => {
    if (!clientId) return;
    const { data } = await api.get("/analytics", { params: { client_id: clientId, month } });
    const existing = data[0];
    if (existing) {
      setForm({
        views: existing.views || 0,
        reach: existing.reach || 0,
        impressions: existing.impressions || 0,
        followers_gained: existing.followers_gained || 0,
        engagement_rate: existing.engagement_rate || 0,
        profile_visits: existing.profile_visits || 0,
        website_clicks: existing.website_clicks || 0,
        best_reel: existing.best_reel || EMPTY.best_reel,
        best_post: existing.best_post || EMPTY.best_post,
        trend: existing.trend || [],
        audience: existing.audience || {},
        video: existing.video || {},
      });
      setAdvancedJson(JSON.stringify({
        trend: existing.trend || [],
        audience: existing.audience || {},
        video: existing.video || {},
      }, null, 2));
    } else {
      setForm(EMPTY);
      setAdvancedJson(JSON.stringify({ trend: [], audience: {}, video: {} }, null, 2));
    }
    setJsonError("");
  };

  useEffect(() => { if (clientId) loadAnalytics(); /* eslint-disable-next-line */ }, [clientId, month]);

  const save = async () => {
    setSaving(true);
    setJsonError("");
    let nested = { trend: form.trend, audience: form.audience, video: form.video };
    try {
      nested = JSON.parse(advancedJson || "{}");
    } catch (e) {
      setJsonError("Invalid JSON in advanced section. Fix it before saving.");
      setSaving(false);
      return;
    }
    try {
      await api.post("/analytics", {
        client_id: clientId, month,
        views: Number(form.views) || 0,
        reach: Number(form.reach) || 0,
        impressions: Number(form.impressions) || 0,
        followers_gained: Number(form.followers_gained) || 0,
        engagement_rate: Number(form.engagement_rate) || 0,
        profile_visits: Number(form.profile_visits) || 0,
        website_clicks: Number(form.website_clicks) || 0,
        best_reel: form.best_reel,
        best_post: form.best_post,
        trend: nested.trend || [],
        audience: nested.audience || {},
        video: nested.video || {},
      });
      toast.success("Analytics saved");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <><PageHeader title="Analytics" /><Skeleton className="h-96" /></>;

  if (clients.length === 0) {
    return <><PageHeader title="Analytics" /><EmptyState title="No clients" description="Create a client before editing analytics." /></>;
  }

  const NumField = ({ k, label, step = 1, suffix }) => (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="mt-1.5 relative">
        <Input
          type="number"
          step={step}
          value={form[k]}
          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
          className="rounded-xl tabular pr-10"
          data-testid={`analytics-${k}`}
        />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[hsl(var(--text-tertiary))]">{suffix}</span>}
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Enter the KPIs that drive every client's dashboard."
        testId="admin-analytics-header"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={loadAnalytics} className="rounded-xl" data-testid="reload-analytics">
              <RotateCcw size={14} className="mr-1.5" /> Reset
            </Button>
            <Button onClick={save} disabled={saving} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="save-analytics">
              <Save size={14} className="mr-1.5" /> {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        }
      />

      <Card className="mb-6">
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Client</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger className="mt-1.5 rounded-xl" data-testid="analytics-client"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Month</Label>
              <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1.5 rounded-xl" data-testid="analytics-month" />
            </div>
          </div>
        </CardBody>
      </Card>

      <Card className="mb-6">
        <CardBody>
          <h3 className="text-sm font-semibold mb-5">Core KPIs</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <NumField k="views" label="Views" />
            <NumField k="reach" label="Reach" />
            <NumField k="impressions" label="Impressions" />
            <NumField k="followers_gained" label="Followers Gained" />
            <NumField k="engagement_rate" label="Engagement Rate" step={0.01} suffix="%" />
            <NumField k="profile_visits" label="Profile Visits" />
            <NumField k="website_clicks" label="Website Clicks" />
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardBody>
            <h3 className="text-sm font-semibold mb-4">Best performing reel</h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Title</Label>
                <Input value={form.best_reel?.title || ""} onChange={(e) => setForm({ ...form, best_reel: { ...form.best_reel, title: e.target.value } })} className="mt-1.5 rounded-xl" data-testid="best-reel-title" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Views</Label>
                  <Input type="number" value={form.best_reel?.views || 0} onChange={(e) => setForm({ ...form, best_reel: { ...form.best_reel, views: Number(e.target.value) } })} className="mt-1.5 rounded-xl" />
                </div>
                <div>
                  <Label className="text-xs">Engagement %</Label>
                  <Input type="number" step="0.01" value={form.best_reel?.engagement || 0} onChange={(e) => setForm({ ...form, best_reel: { ...form.best_reel, engagement: Number(e.target.value) } })} className="mt-1.5 rounded-xl" />
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <h3 className="text-sm font-semibold mb-4">Best performing post</h3>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Title</Label>
                <Input value={form.best_post?.title || ""} onChange={(e) => setForm({ ...form, best_post: { ...form.best_post, title: e.target.value } })} className="mt-1.5 rounded-xl" data-testid="best-post-title" />
              </div>
              <div>
                <Label className="text-xs">Reach</Label>
                <Input type="number" value={form.best_post?.reach || 0} onChange={(e) => setForm({ ...form, best_post: { ...form.best_post, reach: Number(e.target.value) } })} className="mt-1.5 rounded-xl" />
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody>
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold">Advanced (weekly trend, audience, video retention)</h3>
              <p className="text-xs text-[hsl(var(--text-secondary))] mt-1 max-w-xl">
                Edit as JSON. Structure is mirrored to the client's analytics charts.
                Leave empty (<code>{`{}`}</code>) to show "no data yet".
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg text-xs"
              onClick={() => setAdvancedJson(JSON.stringify({
                trend: [
                  { label: "Wk 1", views: 0, reach: 0 },
                  { label: "Wk 2", views: 0, reach: 0 },
                  { label: "Wk 3", views: 0, reach: 0 },
                  { label: "Wk 4", views: 0, reach: 0 },
                ],
                audience: {
                  age: [{ range: "18-24", value: 0 }, { range: "25-34", value: 0 }, { range: "35-44", value: 0 }, { range: "45+", value: 0 }],
                  gender: [{ label: "Female", value: 50 }, { label: "Male", value: 50 }],
                  cities: [{ name: "Mumbai", value: 0 }],
                },
                video: {
                  avg_watch_time: 0, hook_rate: 0, hold_rate: 0, completion_rate: 0,
                  retention: [{ second: 0, value: 100 }, { second: 5, value: 80 }, { second: 15, value: 50 }],
                },
              }, null, 2))}
              data-testid="insert-template"
            >
              Insert template
            </Button>
          </div>
          <textarea
            value={advancedJson}
            onChange={(e) => { setAdvancedJson(e.target.value); setJsonError(""); }}
            className="w-full min-h-[320px] rounded-xl border border-[hsl(var(--border))] p-3 text-xs font-mono outline-none focus:ring-2 focus:ring-honey/30"
            spellCheck={false}
            data-testid="analytics-advanced-json"
          />
          {jsonError && (
            <p className="text-xs text-red-600 mt-2" data-testid="json-error">{jsonError}</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
