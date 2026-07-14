import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { formatDate } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ChevronLeft, Lock, Unlock, Minus } from "lucide-react";

const ALL_PERMISSIONS = [
  { key: "analytics_basic", label: "Basic Analytics" },
  { key: "analytics_advanced", label: "Advanced Analytics" },
  { key: "audience_insights", label: "Audience Insights" },
  { key: "video_analytics", label: "Video Analytics" },
  { key: "competitor_analysis", label: "Competitor Analysis" },
  { key: "deliverables", label: "Deliverables" },
  { key: "invoices", label: "Invoices" },
  { key: "calendar", label: "Calendar" },
  { key: "reports", label: "Monthly Reports" },
  { key: "brand_assets", label: "Brand Assets" },
  { key: "meta_ads", label: "Meta Ads" },
];

export default function AdminClientDetail() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get(`/clients/${id}`).then((r) => r.data),
      api.get("/packages").then((r) => r.data),
    ]).then(([c, p]) => {
      setClient(c); setPackages(p);
    }).finally(() => setLoading(false));
  };
  useEffect(load, [id]);

  const update = async (patch) => {
    await api.patch(`/clients/${id}`, patch);
    toast.success("Saved");
    load();
  };

  if (loading || !client) return <Skeleton className="h-96" />;

  const packagePerms = new Set(client.package?.permissions || []);
  const overrides = client.permission_overrides || {};

  // effective state per permission:
  //  - "grant" → forced on (even if not in package)
  //  - "revoke" → forced off (locked even though package has it)
  //  - "default" → inherits from package
  const getState = (key) => {
    if (overrides[key] === "grant") return "grant";
    if (overrides[key] === "revoke") return "revoke";
    return packagePerms.has(key) ? "default-on" : "default-off";
  };

  const setOverride = async (key, nextState) => {
    const next = { ...(client.permission_overrides || {}) };
    if (nextState === "default") {
      delete next[key];
    } else {
      next[key] = nextState; // "grant" or "revoke"
    }
    await api.patch(`/clients/${id}`, { permission_overrides: next });
    toast.success("Permission updated");
    load();
  };

  return (
    <div>
      <Link to="/admin/clients" className="inline-flex items-center gap-1 text-sm text-[hsl(var(--text-secondary))] mb-4 hover:text-foreground">
        <ChevronLeft size={14} /> Back to clients
      </Link>
      <PageHeader title={client.business_name} subtitle={`${client.owner_name} · ${client.client_type}`} actions={<StatusBadge status={client.status} />} testId="client-detail-header" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardBody>
            <h3 className="text-sm font-semibold mb-5">General information</h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Business name" value={client.business_name} onChange={(v) => update({ business_name: v })} />
              <Field label="Owner name" value={client.owner_name} onChange={(v) => update({ owner_name: v })} />
              <Field label="Email" value={client.email} onChange={(v) => update({ email: v })} />
              <Field label="Phone" value={client.phone} onChange={(v) => update({ phone: v })} />
              <Field label="Address" value={client.address} onChange={(v) => update({ address: v })} />
              <Field label="GST" value={client.gst} onChange={(v) => update({ gst: v })} />
              <Field label="Renewal date" value={client.renewal_date} onChange={(v) => update({ renewal_date: v })} type="date" />
              <Field label="Account manager" value={client.account_manager} onChange={(v) => update({ account_manager: v })} />
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={client.status} onValueChange={(v) => update({ status: v })}>
                  <SelectTrigger className="mt-1.5 rounded-xl" data-testid="client-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Client type</Label>
                <Select value={client.client_type} onValueChange={(v) => update({ client_type: v })}>
                  <SelectTrigger className="mt-1.5 rounded-xl" data-testid="client-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="creator">Creator</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Package</Label>
                <Select value={client.package_id || ""} onValueChange={(v) => update({ package_id: v })}>
                  <SelectTrigger className="mt-1.5 rounded-xl" data-testid="client-package"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {packages.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-sm font-semibold mb-5">Package</h3>
            {client.package ? (
              <>
                <div className="text-2xl font-semibold tracking-tight">{client.package.name}</div>
                <div className="text-sm text-[hsl(var(--text-secondary))] mt-1">₹{Number(client.package.price).toLocaleString("en-IN")} / {client.package.billing_cycle}</div>
                <div className="mt-5 space-y-2">
                  {(client.package.features || []).map((f) => (
                    <div key={f.key} className="flex items-center justify-between text-sm">
                      <span className="text-[hsl(var(--text-secondary))]">{f.label}</span>
                      <span className="font-medium tabular">{String(f.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <div className="text-sm text-[hsl(var(--text-secondary))]">No package assigned</div>}
          </CardBody>
        </Card>
      </div>

      {/* Per-client permission overrides */}
      <Card className="mt-6">
        <CardBody>
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold">Dashboard access & lock controls</h3>
              <p className="text-xs text-[hsl(var(--text-secondary))] mt-1 max-w-xl">
                Defaults follow the assigned package. Override any feature for this client
                without changing the package itself.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[hsl(var(--border-light))] mt-4">
            {ALL_PERMISSIONS.map((perm) => {
              const state = getState(perm.key);
              return (
                <div key={perm.key} className="py-3 flex items-center justify-between gap-4" data-testid={`override-row-${perm.key}`}>
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{perm.label}</div>
                    <div className="text-xs text-[hsl(var(--text-secondary))]">
                      {state === "default-on" && "Unlocked by package"}
                      {state === "default-off" && "Locked by package"}
                      {state === "grant" && "Manually unlocked for this client"}
                      {state === "revoke" && "Manually locked for this client"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-[hsl(var(--bg-tertiary))] p-1">
                    <OverrideBtn
                      active={overrides[perm.key] === undefined}
                      onClick={() => setOverride(perm.key, "default")}
                      icon={<Minus size={12} />}
                      label="Default"
                      testId={`override-${perm.key}-default`}
                    />
                    <OverrideBtn
                      active={overrides[perm.key] === "grant"}
                      onClick={() => setOverride(perm.key, "grant")}
                      icon={<Unlock size={12} />}
                      label="Unlock"
                      tone="success"
                      testId={`override-${perm.key}-grant`}
                    />
                    <OverrideBtn
                      active={overrides[perm.key] === "revoke"}
                      onClick={() => setOverride(perm.key, "revoke")}
                      icon={<Lock size={12} />}
                      label="Lock"
                      tone="warn"
                      testId={`override-${perm.key}-revoke`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardBody>
          <h3 className="text-sm font-semibold mb-3">Notes</h3>
          <textarea
            className="w-full min-h-[100px] rounded-xl border border-[hsl(var(--border))] p-3 text-sm outline-none focus:ring-2 focus:ring-honey/30"
            defaultValue={client.notes}
            onBlur={(e) => e.target.value !== client.notes && update({ notes: e.target.value })}
            data-testid="client-notes"
          />
        </CardBody>
      </Card>
    </div>
  );
}

function OverrideBtn({ active, onClick, icon, label, tone, testId }) {
  const base = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition";
  let activeCls = "bg-white shadow-soft text-foreground";
  if (tone === "success" && active) activeCls = "bg-emerald-50 text-emerald-700 shadow-soft";
  if (tone === "warn" && active) activeCls = "bg-amber-50 text-amber-700 shadow-soft";
  return (
    <button
      onClick={onClick}
      className={`${base} ${active ? activeCls : "text-[hsl(var(--text-secondary))] hover:text-foreground"}`}
      data-testid={testId}
    >
      {icon} {label}
    </button>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  const [v, setV] = useState(value || "");
  useEffect(() => setV(value || ""), [value]);
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v !== (value || "") && onChange(v)}
        className="mt-1.5 rounded-xl"
      />
    </div>
  );
}
