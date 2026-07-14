import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Plus, X } from "lucide-react";
import { toast } from "sonner";

const EMPTY = {
  logo_link: "", guidelines_link: "",
  fonts: [], colors: [],
  assets_folder: "", raw_files_folder: "", product_photos_folder: "",
};

export default function AdminBrandAssets() {
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/clients").then((r) => {
      setClients(r.data);
      if (r.data.length > 0 && !clientId) setClientId(r.data[0].id);
    }).finally(() => setLoading(false));
    // eslint-disable-next-line
  }, []);

  const loadAssets = async () => {
    if (!clientId) return;
    const { data } = await api.get(`/brand-assets/${clientId}`);
    if (data) {
      setForm({
        logo_link: data.logo_link || "",
        guidelines_link: data.guidelines_link || "",
        fonts: data.fonts || [],
        colors: data.colors || [],
        assets_folder: data.assets_folder || "",
        raw_files_folder: data.raw_files_folder || "",
        product_photos_folder: data.product_photos_folder || "",
      });
    } else {
      setForm(EMPTY);
    }
  };
  useEffect(() => { if (clientId) loadAssets(); /* eslint-disable-next-line */ }, [clientId]);

  const save = async () => {
    setSaving(true);
    try {
      await api.post("/brand-assets", { client_id: clientId, ...form });
      toast.success("Brand assets saved");
    } catch { toast.error("Failed"); }
    finally { setSaving(false); }
  };

  const addColor = () => setForm({ ...form, colors: [...form.colors, { name: "", hex: "#000000" }] });
  const updColor = (i, p) => setForm({ ...form, colors: form.colors.map((c, idx) => idx === i ? { ...c, ...p } : c) });
  const rmColor = (i) => setForm({ ...form, colors: form.colors.filter((_, idx) => idx !== i) });

  const addFont = () => setForm({ ...form, fonts: [...form.fonts, { name: "", weight: "" }] });
  const updFont = (i, p) => setForm({ ...form, fonts: form.fonts.map((f, idx) => idx === i ? { ...f, ...p } : f) });
  const rmFont = (i) => setForm({ ...form, fonts: form.fonts.filter((_, idx) => idx !== i) });

  if (loading) return <><PageHeader title="Brand Assets" /><Skeleton className="h-96" /></>;

  const selectedClient = clients.find((c) => c.id === clientId);
  const isCreator = selectedClient?.client_type === "creator";

  return (
    <div>
      <PageHeader
        title="Brand Assets"
        subtitle="Manage the brand kit visible to each business client."
        testId="admin-brand-assets-header"
        actions={
          <Button onClick={save} disabled={saving || !clientId} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="save-brand-assets">
            <Save size={14} className="mr-1.5" /> {saving ? "Saving…" : "Save changes"}
          </Button>
        }
      />

      <Card className="mb-6">
        <CardBody>
          <Label className="text-xs">Client</Label>
          <Select value={clientId} onValueChange={setClientId}>
            <SelectTrigger className="mt-1.5 rounded-xl max-w-md" data-testid="brand-client"><SelectValue /></SelectTrigger>
            <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
          </Select>
          {isCreator && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-3 max-w-md">
              This client is a Creator. The Brand Assets page shows them a tailored
              empty state instead of these fields.
            </p>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardBody>
            <h3 className="text-sm font-semibold mb-4">Google Drive links</h3>
            <div className="space-y-3">
              <LinkField label="Logo folder" k="logo_link" form={form} setForm={setForm} />
              <LinkField label="Brand guidelines (PDF)" k="guidelines_link" form={form} setForm={setForm} />
              <LinkField label="Asset folder" k="assets_folder" form={form} setForm={setForm} />
              <LinkField label="Raw files folder" k="raw_files_folder" form={form} setForm={setForm} />
              <LinkField label="Product photos folder" k="product_photos_folder" form={form} setForm={setForm} />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">Brand colors</h3>
              <button type="button" onClick={addColor} className="text-xs text-honey hover:underline inline-flex items-center gap-1" data-testid="add-color">
                <Plus size={12} /> Add color
              </button>
            </div>
            <div className="space-y-2">
              {form.colors.length === 0 && (
                <p className="text-xs text-[hsl(var(--text-secondary))] italic">No colors yet.</p>
              )}
              {form.colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2" data-testid={`color-row-${i}`}>
                  <input
                    type="color"
                    value={c.hex || "#000000"}
                    onChange={(e) => updColor(i, { hex: e.target.value })}
                    className="w-10 h-10 rounded-lg border border-[hsl(var(--border))] cursor-pointer"
                  />
                  <Input value={c.name} onChange={(e) => updColor(i, { name: e.target.value })} placeholder="Color name" className="rounded-lg h-10 flex-1" />
                  <Input value={c.hex} onChange={(e) => updColor(i, { hex: e.target.value })} placeholder="#000000" className="rounded-lg h-10 w-28 font-mono text-sm" />
                  <button type="button" onClick={() => rmColor(i)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-7 pt-5 border-t border-[hsl(var(--border-light))]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">Fonts</h3>
                <button type="button" onClick={addFont} className="text-xs text-honey hover:underline inline-flex items-center gap-1" data-testid="add-font">
                  <Plus size={12} /> Add font
                </button>
              </div>
              <div className="space-y-2">
                {form.fonts.length === 0 && (
                  <p className="text-xs text-[hsl(var(--text-secondary))] italic">No fonts yet.</p>
                )}
                {form.fonts.map((f, i) => (
                  <div key={i} className="flex items-center gap-2" data-testid={`font-row-${i}`}>
                    <Input value={f.name} onChange={(e) => updFont(i, { name: e.target.value })} placeholder="Font name" className="rounded-lg h-10 flex-1" />
                    <Input value={f.weight} onChange={(e) => updFont(i, { weight: e.target.value })} placeholder="Weight (Regular, Bold)" className="rounded-lg h-10 flex-1" />
                    <button type="button" onClick={() => rmFont(i)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function LinkField({ label, k, form, setForm }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type="url"
        value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        placeholder="https://drive.google.com/..."
        className="mt-1.5 rounded-xl"
        data-testid={`brand-${k}`}
      />
    </div>
  );
}
