import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Check, Pencil, X } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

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

const EMPTY_FORM = { name: "", description: "", price: 0, billing_cycle: "monthly", features: [], permissions: [] };

export default function AdminPackages() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null); // package being edited or null
  const [form, setForm] = useState(EMPTY_FORM);

  const load = () => {
    setLoading(true);
    api.get("/packages").then((r) => setPackages(r.data)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm(EMPTY_FORM); setCreateOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name, description: p.description || "", price: p.price || 0,
      billing_cycle: p.billing_cycle || "monthly",
      features: (p.features || []).map((f) => ({ ...f })),
      permissions: [...(p.permissions || [])],
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.patch(`/packages/${editing.id}`, form);
        toast.success("Package updated");
        setEditing(null);
      } else {
        await api.post("/packages", form);
        toast.success("Package created");
        setCreateOpen(false);
      }
      load();
    } catch (e) { toast.error("Failed"); }
  };

  const del = async (id) => {
    if (!confirm("Delete this package?")) return;
    await api.delete(`/packages/${id}`);
    toast.success("Deleted");
    load();
  };

  const togglePerm = async (pkg, perm) => {
    const next = pkg.permissions.includes(perm)
      ? pkg.permissions.filter((p) => p !== perm)
      : [...pkg.permissions, perm];
    await api.patch(`/packages/${pkg.id}`, { permissions: next });
    load();
  };

  const addFeature = () => {
    setForm({ ...form, features: [...form.features, { key: "", label: "", type: "quantity", value: 1 }] });
  };
  const updateFeature = (idx, patch) => {
    const next = form.features.map((f, i) => i === idx ? { ...f, ...patch } : f);
    setForm({ ...form, features: next });
  };
  const removeFeature = (idx) => {
    setForm({ ...form, features: form.features.filter((_, i) => i !== idx) });
  };

  const dialogOpen = createOpen || editing !== null;
  const closeDialog = () => { setCreateOpen(false); setEditing(null); };

  return (
    <div>
      <PageHeader
        title="Packages"
        subtitle="Build and price the offerings your clients subscribe to."
        testId="admin-packages-header"
        actions={
          <Button onClick={openCreate} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-package-btn">
            <Plus size={16} className="mr-1.5" /> New package
          </Button>
        }
      />

      <Dialog open={dialogOpen} onOpenChange={(o) => !o && closeDialog()}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="package-dialog">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Create package"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Name</Label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 rounded-xl" data-testid="pkg-name" />
              </div>
              <div>
                <Label className="text-xs">Monthly price (INR)</Label>
                <Input type="number" required value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} className="mt-1.5 rounded-xl" data-testid="pkg-price" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 rounded-xl" data-testid="pkg-description" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs">Features</Label>
                <button type="button" onClick={addFeature} className="text-xs text-honey hover:underline inline-flex items-center gap-1" data-testid="add-feature">
                  <Plus size={12} /> Add feature
                </button>
              </div>
              <div className="space-y-2">
                {form.features.map((f, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center" data-testid={`feature-row-${idx}`}>
                    <Input className="col-span-3 rounded-xl text-sm h-9" placeholder="key (e.g. reels)" value={f.key} onChange={(e) => updateFeature(idx, { key: e.target.value })} />
                    <Input className="col-span-4 rounded-xl text-sm h-9" placeholder="Label" value={f.label} onChange={(e) => updateFeature(idx, { label: e.target.value })} />
                    <select
                      className="col-span-2 rounded-xl text-sm h-9 border border-[hsl(var(--border))] px-2 bg-white"
                      value={f.type}
                      onChange={(e) => updateFeature(idx, { type: e.target.value, value: e.target.value === "boolean" ? true : e.target.value === "quantity" ? 1 : "" })}
                    >
                      <option value="quantity">qty</option>
                      <option value="boolean">bool</option>
                      <option value="text">text</option>
                    </select>
                    {f.type === "boolean" ? (
                      <select className="col-span-2 rounded-xl text-sm h-9 border border-[hsl(var(--border))] px-2 bg-white" value={String(f.value)} onChange={(e) => updateFeature(idx, { value: e.target.value === "true" })}>
                        <option value="true">Included</option>
                        <option value="false">Not included</option>
                      </select>
                    ) : (
                      <Input
                        type={f.type === "quantity" ? "number" : "text"}
                        className="col-span-2 rounded-xl text-sm h-9"
                        value={f.value}
                        onChange={(e) => updateFeature(idx, { value: f.type === "quantity" ? parseInt(e.target.value) || 0 : e.target.value })}
                      />
                    )}
                    <button type="button" onClick={() => removeFeature(idx)} className="col-span-1 text-[hsl(var(--text-tertiary))] hover:text-red-600 flex justify-center" data-testid={`remove-feature-${idx}`}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
                {form.features.length === 0 && (
                  <p className="text-xs text-[hsl(var(--text-secondary))] italic">No features yet. Add quantity-based (reels, stories) or boolean (Meta Ads) items.</p>
                )}
              </div>
            </div>

            <div>
              <Label className="text-xs mb-2 block">Permissions unlocked</Label>
              <div className="flex flex-wrap gap-2">
                {ALL_PERMISSIONS.map((perm) => {
                  const on = form.permissions.includes(perm.key);
                  return (
                    <button
                      key={perm.key}
                      type="button"
                      onClick={() => {
                        const next = on ? form.permissions.filter((p) => p !== perm.key) : [...form.permissions, perm.key];
                        setForm({ ...form, permissions: next });
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition ${on ? "bg-honey-light border-honey/30 text-foreground" : "bg-white border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] hover:border-foreground"}`}
                    >
                      {on && <Check size={11} />}
                      {perm.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
              <Button type="submit" className="bg-foreground text-white hover:bg-foreground/90" data-testid="save-package">{editing ? "Save changes" : "Create package"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" />
        </div>
      ) : packages.length === 0 ? (
        <EmptyState title="No packages yet" description="Create your first package to assign to clients." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {packages.map((p) => (
            <Card key={p.id} data-testid={`package-card-${p.id}`}>
              <CardBody>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-lg font-semibold">{p.name}</div>
                    <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">{p.billing_cycle}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(p)} className="text-[hsl(var(--text-tertiary))] hover:text-foreground p-1" data-testid={`edit-package-${p.id}`}>
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => del(p.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`delete-package-${p.id}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="edi-kpi text-3xl">₹{Number(p.price).toLocaleString("en-IN")}</div>
                <p className="text-sm text-[hsl(var(--text-secondary))] mt-2 min-h-[40px]">{p.description}</p>

                <div className="mt-4 pt-4 border-t border-[hsl(var(--border-light))]">
                  <div className="edi-label mb-3">Features</div>
                  <div className="space-y-1.5">
                    {(p.features || []).map((f) => (
                      <div key={f.key} className="flex items-center justify-between text-sm">
                        <span className="text-[hsl(var(--text-secondary))]">{f.label}</span>
                        <span className="font-medium tabular">{String(f.value)}</span>
                      </div>
                    ))}
                    {(p.features || []).length === 0 && (
                      <p className="text-xs text-[hsl(var(--text-tertiary))] italic">No features defined</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[hsl(var(--border-light))]">
                  <div className="edi-label mb-3">Permissions unlocked</div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_PERMISSIONS.map((perm) => {
                      const on = p.permissions.includes(perm.key);
                      return (
                        <button
                          key={perm.key}
                          onClick={() => togglePerm(p, perm.key)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition ${on ? "bg-honey-light border-honey/30 text-foreground" : "bg-white border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] hover:border-foreground"}`}
                          data-testid={`perm-toggle-${p.id}-${perm.key}`}
                        >
                          {on && <Check size={11} />}
                          {perm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
