import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, X, FileText, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";

const EMPTY = {
  client_id: "", month: new Date().toISOString().slice(0, 7),
  title: "", summary: "", sections: [], pdf_link: "", published: true,
};

export default function AdminReports() {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // report | "new" | null
  const [form, setForm] = useState(EMPTY);
  const [filterClient, setFilterClient] = useState("all");

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/reports").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([r, c]) => { setItems(r); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm(EMPTY); setEditing("new"); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({
      client_id: r.client_id, month: r.month, title: r.title,
      summary: r.summary || "",
      sections: (r.sections || []).map((s) => ({ ...s })),
      pdf_link: r.pdf_link || "",
      published: r.published !== false,
    });
  };
  const close = () => { setEditing(null); setForm(EMPTY); };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing === "new") {
        await api.post("/reports", form);
        toast.success("Report published");
      } else {
        await api.patch(`/reports/${editing.id}`, form);
        toast.success("Report updated");
      }
      close();
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    }
  };

  const del = async (id) => {
    if (!confirm("Delete this report? This cannot be undone.")) return;
    await api.delete(`/reports/${id}`);
    toast.success("Deleted");
    load();
  };

  const addSection = () => setForm({ ...form, sections: [...form.sections, { heading: "", body: "" }] });
  const updateSection = (i, patch) =>
    setForm({ ...form, sections: form.sections.map((s, idx) => idx === i ? { ...s, ...patch } : s) });
  const removeSection = (i) =>
    setForm({ ...form, sections: form.sections.filter((_, idx) => idx !== i) });

  const filtered = items.filter((r) => filterClient === "all" || r.client_id === filterClient);

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Author and publish monthly performance reports for clients."
        testId="admin-reports-header"
        actions={
          <Button onClick={openCreate} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-report-btn">
            <Plus size={16} className="mr-1.5" /> New report
          </Button>
        }
      />

      <div className="flex gap-3 mb-6">
        <Select value={filterClient} onValueChange={setFilterClient}>
          <SelectTrigger className="w-56 rounded-xl" data-testid="filter-report-client"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? <Skeleton className="h-96" /> : filtered.length === 0 ? (
        <EmptyState
          title="No reports yet"
          description="Author your first monthly report — it appears in the client's Reports section instantly."
          action={
            <Button onClick={openCreate} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="empty-add-report-btn">
              <Plus size={16} className="mr-1.5" /> New report
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((r) => {
            const client = clients.find((c) => c.id === r.client_id);
            return (
              <Card key={r.id} data-testid={`report-card-${r.id}`}>
                <CardBody>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <div className="edi-label">{r.month}</div>
                      <div className="text-base font-semibold mt-1.5 leading-snug">{r.title}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] mt-1">{client?.business_name || "—"}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => openEdit(r)} className="text-[hsl(var(--text-tertiary))] hover:text-foreground p-1.5" data-testid={`edit-report-${r.id}`}>
                        <Pencil size={14} />
                      </button>
                      <button onClick={() => del(r.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1.5" data-testid={`delete-report-${r.id}`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[hsl(var(--text-secondary))] line-clamp-3 min-h-[60px]">{r.summary}</p>
                  <div className="mt-4 pt-4 border-t border-[hsl(var(--border-light))] flex items-center justify-between text-xs">
                    <span className="text-[hsl(var(--text-secondary))]">
                      {(r.sections || []).length} section{(r.sections || []).length === 1 ? "" : "s"} ·{" "}
                      <span className={r.published ? "text-emerald-700" : "text-amber-700"}>
                        {r.published ? "Published" : "Draft"}
                      </span>
                    </span>
                    {r.pdf_link && (
                      <a href={r.pdf_link} target="_blank" rel="noopener noreferrer" className="text-honey hover:underline inline-flex items-center gap-1">
                        PDF <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="report-dialog">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Author new report" : `Edit report`}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Client</Label>
                <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                  <SelectTrigger className="mt-1.5 rounded-xl" data-testid="report-client"><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>
                    {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Month (YYYY-MM)</Label>
                <Input
                  type="month"
                  required
                  value={form.month}
                  onChange={(e) => setForm({ ...form, month: e.target.value })}
                  className="mt-1.5 rounded-xl"
                  data-testid="report-month"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs">Title</Label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1.5 rounded-xl"
                placeholder="Performance Report — Nov 2026"
                data-testid="report-title"
              />
            </div>

            <div>
              <Label className="text-xs">Executive summary</Label>
              <textarea
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="mt-1.5 w-full min-h-[90px] rounded-xl border border-[hsl(var(--border))] p-3 text-sm outline-none focus:ring-2 focus:ring-honey/30"
                placeholder="One-paragraph summary the client sees at the top of the report."
                data-testid="report-summary"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs">Sections</Label>
                <button type="button" onClick={addSection} className="text-xs text-honey hover:underline inline-flex items-center gap-1" data-testid="add-section-btn">
                  <Plus size={12} /> Add section
                </button>
              </div>
              <div className="space-y-3">
                {form.sections.length === 0 && (
                  <p className="text-xs text-[hsl(var(--text-secondary))] italic">
                    No sections yet. Add sections like Overview, Top Performer, Recommendations.
                  </p>
                )}
                {form.sections.map((s, i) => (
                  <div key={i} className="rounded-xl border border-[hsl(var(--border-light))] p-3 space-y-2 bg-[hsl(var(--bg-secondary))]" data-testid={`section-row-${i}`}>
                    <div className="flex items-center gap-2">
                      <Input
                        value={s.heading}
                        onChange={(e) => updateSection(i, { heading: e.target.value })}
                        placeholder="Section heading"
                        className="rounded-lg text-sm h-9 bg-white"
                      />
                      <button type="button" onClick={() => removeSection(i)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`remove-section-${i}`}>
                        <X size={14} />
                      </button>
                    </div>
                    <textarea
                      value={s.body}
                      onChange={(e) => updateSection(i, { body: e.target.value })}
                      className="w-full min-h-[70px] rounded-lg border border-[hsl(var(--border))] p-2.5 text-sm outline-none focus:ring-2 focus:ring-honey/30 bg-white"
                      placeholder="Section content..."
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">PDF link (Google Drive)</Label>
                <Input
                  type="url"
                  value={form.pdf_link}
                  onChange={(e) => setForm({ ...form, pdf_link: e.target.value })}
                  placeholder="https://drive.google.com/file/d/..."
                  className="mt-1.5 rounded-xl"
                  data-testid="report-pdf-link"
                />
              </div>
              <div>
                <Label className="text-xs">Visibility</Label>
                <Select
                  value={form.published ? "published" : "draft"}
                  onValueChange={(v) => setForm({ ...form, published: v === "published" })}
                >
                  <SelectTrigger className="mt-1.5 rounded-xl" data-testid="report-visibility"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published (visible to client)</SelectItem>
                    <SelectItem value="draft">Draft (hidden)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" className="bg-foreground text-white hover:bg-foreground/90" data-testid="save-report-btn">
                <FileText size={14} className="mr-1.5" />
                {editing === "new" ? "Publish report" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
