import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

const STATUSES = ["active", "paused", "completed", "scheduled"];
const EMPTY = {
  client_id: "", campaign_name: "", status: "active",
  spend: 0, budget: 0, reach: 0, impressions: 0, results: 0,
  ctr: 0, cpm: 0, cpc: 0, frequency: 0, cost_per_result: 0,
  video_plays: 0, retention: [], audience: {},
  notes: "", start_date: "", end_date: "",
};

export default function AdminMetaAds() {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // doc | "new" | null
  const [form, setForm] = useState(EMPTY);
  const [advancedJson, setAdvancedJson] = useState("{}");
  const [filterClient, setFilterClient] = useState("all");

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/meta-ads").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([d, c]) => { setItems(d); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => {
    setForm(EMPTY);
    setAdvancedJson(JSON.stringify({ retention: [], audience: {} }, null, 2));
    setEditing("new");
  };
  const openEdit = (c) => {
    setForm({
      client_id: c.client_id, campaign_name: c.campaign_name, status: c.status,
      spend: c.spend || 0, budget: c.budget || 0, reach: c.reach || 0,
      impressions: c.impressions || 0, results: c.results || 0,
      ctr: c.ctr || 0, cpm: c.cpm || 0, cpc: c.cpc || 0,
      frequency: c.frequency || 0, cost_per_result: c.cost_per_result || 0,
      video_plays: c.video_plays || 0,
      retention: c.retention || [], audience: c.audience || {},
      notes: c.notes || "", start_date: c.start_date || "", end_date: c.end_date || "",
    });
    setAdvancedJson(JSON.stringify({ retention: c.retention || [], audience: c.audience || {} }, null, 2));
    setEditing(c);
  };
  const close = () => setEditing(null);

  const submit = async (e) => {
    e.preventDefault();
    let nested = { retention: form.retention, audience: form.audience };
    try { nested = JSON.parse(advancedJson || "{}"); }
    catch { toast.error("Invalid JSON in advanced section"); return; }
    const payload = {
      ...form,
      spend: Number(form.spend) || 0, budget: Number(form.budget) || 0,
      reach: Number(form.reach) || 0, impressions: Number(form.impressions) || 0,
      results: Number(form.results) || 0, ctr: Number(form.ctr) || 0,
      cpm: Number(form.cpm) || 0, cpc: Number(form.cpc) || 0,
      frequency: Number(form.frequency) || 0, cost_per_result: Number(form.cost_per_result) || 0,
      video_plays: Number(form.video_plays) || 0,
      retention: nested.retention || [], audience: nested.audience || {},
    };
    try {
      if (editing === "new") {
        await api.post("/meta-ads", payload);
        toast.success("Campaign created");
      } else {
        await api.patch(`/meta-ads/${editing.id}`, payload);
        toast.success("Campaign updated");
      }
      close(); load();
    } catch (err) { toast.error("Failed"); }
  };

  const del = async (id) => {
    if (!confirm("Delete this campaign?")) return;
    await api.delete(`/meta-ads/${id}`);
    toast.success("Deleted"); load();
  };

  const filtered = items.filter((c) => filterClient === "all" || c.client_id === filterClient);

  return (
    <div>
      <PageHeader
        title="Meta Ads"
        subtitle="Manage every campaign that appears on a client's Meta Ads dashboard."
        testId="admin-metaads-header"
        actions={
          <Button onClick={openCreate} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-metaad-btn">
            <Plus size={16} className="mr-1.5" /> New campaign
          </Button>
        }
      />

      <div className="mb-6">
        <Select value={filterClient} onValueChange={setFilterClient}>
          <SelectTrigger className="w-56 rounded-xl" data-testid="filter-metaad-client"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? <Skeleton className="h-96" /> : filtered.length === 0 ? (
        <EmptyState title="No campaigns yet" description="Create your first Meta ads campaign — it appears live on the client dashboard." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c) => {
            const client = clients.find((x) => x.id === c.client_id);
            return (
              <Card key={c.id} data-testid={`metaad-card-${c.id}`}>
                <CardBody>
                  <div className="flex items-start justify-between mb-3 gap-3">
                    <div className="min-w-0">
                      <div className="text-base font-semibold leading-snug">{c.campaign_name}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] mt-1">{client?.business_name || "—"}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => openEdit(c)} className="text-[hsl(var(--text-tertiary))] hover:text-foreground p-1.5" data-testid={`edit-metaad-${c.id}`}>
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => del(c.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1.5" data-testid={`delete-metaad-${c.id}`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <StatusBadge status={c.status} />
                    <span className="text-[hsl(var(--text-secondary))]">{formatDate(c.start_date)} → {formatDate(c.end_date)}</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-[hsl(var(--border-light))] grid grid-cols-3 gap-3">
                    <Mini label="Spend" value={formatCurrency(c.spend)} />
                    <Mini label="Reach" value={formatNumber(c.reach)} />
                    <Mini label="CTR" value={`${c.ctr}%`} />
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="metaad-dialog">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "New campaign" : "Edit campaign"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Client</Label>
                <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                  <SelectTrigger className="mt-1.5 rounded-xl" data-testid="metaad-client"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs">Campaign name</Label>
              <Input required value={form.campaign_name} onChange={(e) => setForm({ ...form, campaign_name: e.target.value })} className="mt-1.5 rounded-xl" data-testid="metaad-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field k="spend" form={form} setForm={setForm} label="Spend (₹)" />
              <Field k="budget" form={form} setForm={setForm} label="Budget (₹)" />
              <Field k="reach" form={form} setForm={setForm} label="Reach" />
              <Field k="impressions" form={form} setForm={setForm} label="Impressions" />
              <Field k="results" form={form} setForm={setForm} label="Results" />
              <Field k="video_plays" form={form} setForm={setForm} label="Video Plays" />
              <Field k="ctr" form={form} setForm={setForm} label="CTR %" step="0.01" />
              <Field k="cpm" form={form} setForm={setForm} label="CPM" step="0.01" />
              <Field k="cpc" form={form} setForm={setForm} label="CPC" step="0.01" />
              <Field k="frequency" form={form} setForm={setForm} label="Frequency" step="0.01" />
              <Field k="cost_per_result" form={form} setForm={setForm} label="Cost / Result" step="0.01" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Start date</Label>
                <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="mt-1.5 rounded-xl" />
              </div>
              <div>
                <Label className="text-xs">End date</Label>
                <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="mt-1.5 rounded-xl" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs">Retention + audience (JSON)</Label>
              <textarea
                value={advancedJson}
                onChange={(e) => setAdvancedJson(e.target.value)}
                className="mt-1.5 w-full min-h-[160px] rounded-xl border border-[hsl(var(--border))] p-3 text-xs font-mono outline-none focus:ring-2 focus:ring-honey/30"
                spellCheck={false}
                data-testid="metaad-advanced-json"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" className="bg-foreground text-white hover:bg-foreground/90" data-testid="save-metaad-btn">
                {editing === "new" ? "Create campaign" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Mini({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-[hsl(var(--text-tertiary))]">{label}</div>
      <div className="text-sm font-semibold tabular mt-0.5">{value}</div>
    </div>
  );
}

function Field({ k, form, setForm, label, step = "1" }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type="number" step={step}
        value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        className="mt-1.5 rounded-xl tabular"
      />
    </div>
  );
}
