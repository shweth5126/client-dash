import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";

const CATEGORIES = ["reel", "graphic", "story", "video", "photo", "script", "raw"];
const STATUSES = ["in_progress", "review", "completed"];

export default function AdminDeliverables() {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterClient, setFilterClient] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({
    client_id: "", title: "", category: "reel", status: "in_progress", drive_link: "",
    description: "", deliverable_date: new Date().toISOString().slice(0, 10), quantity: 1,
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/deliverables").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([d, c]) => { setItems(d); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/deliverables", form);
      toast.success("Deliverable published");
      setDialog(false);
      setForm({ client_id: "", title: "", category: "reel", status: "in_progress", drive_link: "", description: "", deliverable_date: new Date().toISOString().slice(0, 10), quantity: 1 });
      load();
    } catch (err) { toast.error("Failed"); }
  };

  const del = async (id) => {
    if (!confirm("Delete deliverable?")) return;
    await api.delete(`/deliverables/${id}`);
    toast.success("Deleted");
    load();
  };

  const filtered = items.filter((i) =>
    (filterClient === "all" || i.client_id === filterClient) &&
    (filterCategory === "all" || i.category === filterCategory)
  );

  return (
    <div>
      <PageHeader
        title="Deliverables"
        subtitle="Every piece of work delivered — backed by Google Drive."
        testId="admin-deliverables-header"
        actions={
          <Dialog open={dialog} onOpenChange={setDialog}>
            <DialogTrigger asChild>
              <Button className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-deliverable-btn">
                <Plus size={16} className="mr-1.5" /> New deliverable
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader><DialogTitle>Publish deliverable</DialogTitle></DialogHeader>
              <form onSubmit={create} className="space-y-3">
                <div>
                  <Label className="text-xs">Client</Label>
                  <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                    <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select client" /></SelectTrigger>
                    <SelectContent>
                      {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Title</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Category</Label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Google Drive link</Label>
                  <Input type="url" value={form.drive_link} onChange={(e) => setForm({ ...form, drive_link: e.target.value })} className="mt-1.5 rounded-xl" placeholder="https://drive.google.com/..." />
                </div>
                <DialogFooter><Button type="submit" className="bg-foreground text-white hover:bg-foreground/90">Publish</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="flex gap-3 mb-6">
        <Select value={filterClient} onValueChange={setFilterClient}>
          <SelectTrigger className="w-48 rounded-xl" data-testid="filter-client"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-40 rounded-xl" data-testid="filter-category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? <Skeleton className="h-96" /> : filtered.length === 0 ? (
        <EmptyState title="No deliverables yet" description="Create deliverables to share work with clients." />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
                <tr>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Title</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Client</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Category</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Status</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Date</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => {
                  const client = clients.find((c) => c.id === d.client_id);
                  return (
                    <tr key={d.id} className="border-b border-[hsl(var(--border-light))] hover:bg-[hsl(var(--bg-secondary))]" data-testid={`deliverable-row-${d.id}`}>
                      <td className="px-6 py-4 text-sm font-medium">{d.title}</td>
                      <td className="px-6 py-4 text-sm">{client?.business_name || "—"}</td>
                      <td className="px-6 py-4 text-sm capitalize">{d.category}</td>
                      <td className="px-6 py-4"><StatusBadge status={d.status} /></td>
                      <td className="px-6 py-4 text-sm">{formatDate(d.deliverable_date)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          {d.drive_link && (
                            <a href={d.drive_link} target="_blank" rel="noopener noreferrer" className="text-xs text-honey inline-flex items-center gap-1 hover:underline" data-testid={`open-drive-${d.id}`}>
                              Drive <ExternalLink size={12} />
                            </a>
                          )}
                          <button onClick={() => del(d.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`delete-deliverable-${d.id}`}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
