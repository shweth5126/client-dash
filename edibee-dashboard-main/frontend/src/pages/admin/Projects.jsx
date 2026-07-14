import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { formatDate } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

const STATUSES = ["planning", "script", "shoot", "editing", "review", "approved", "delivered", "published"];

const EMPTY = {
  client_id: "", name: "", status: "planning", progress: 0,
  expected_completion: "", assigned_team: [], notes: "",
};

export default function AdminProjects() {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // doc | "new" | null
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/projects").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([p, c]) => { setItems(p); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm(EMPTY); setEditing("new"); };
  const openEdit = (p) => {
    setForm({
      client_id: p.client_id, name: p.name, status: p.status,
      progress: p.progress || 0,
      expected_completion: p.expected_completion || "",
      assigned_team: p.assigned_team || [],
      notes: p.notes || "",
    });
    setEditing(p);
  };
  const close = () => setEditing(null);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing === "new") {
        await api.post("/projects", form);
        toast.success("Project created");
      } else {
        await api.patch(`/projects/${editing.id}`, form);
        toast.success("Project updated");
      }
      close();
      load();
    } catch { toast.error("Failed"); }
  };

  const del = async (id) => {
    if (!confirm("Delete this project?")) return;
    await api.delete(`/projects/${id}`);
    toast.success("Deleted");
    load();
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Every active and recent project across the agency."
        testId="admin-projects-header"
        actions={
          <Button onClick={openCreate} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-project-btn">
            <Plus size={16} className="mr-1.5" /> New project
          </Button>
        }
      />

      <Dialog open={editing !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>{editing === "new" ? "Create project" : "Edit project"}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <Label className="text-xs">Client</Label>
              <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                <SelectTrigger className="mt-1.5 rounded-xl" data-testid="project-client"><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Project name</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 rounded-xl" data-testid="project-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Progress %</Label>
                <Input type="number" min={0} max={100} value={form.progress} onChange={(e) => setForm({ ...form, progress: parseInt(e.target.value) || 0 })} className="mt-1.5 rounded-xl" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Expected completion</Label>
              <Input type="date" value={form.expected_completion} onChange={(e) => setForm({ ...form, expected_completion: e.target.value })} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs">Assigned team (comma-separated)</Label>
              <Input
                value={(form.assigned_team || []).join(", ")}
                onChange={(e) => setForm({ ...form, assigned_team: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                className="mt-1.5 rounded-xl"
                placeholder="editor, designer, cinematographer"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" className="bg-foreground text-white hover:bg-foreground/90" data-testid="submit-project">{editing === "new" ? "Create project" : "Save changes"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {loading ? <Skeleton className="h-96" /> : items.length === 0 ? (
        <EmptyState title="No projects yet" description="Create a project to track work for a client." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((p) => {
            const client = clients.find((c) => c.id === p.client_id);
            return (
              <Card key={p.id} data-testid={`project-card-${p.id}`}>
                <CardBody>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="text-sm font-semibold">{p.name}</div>
                      <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">{client?.business_name || "—"}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={p.status} />
                      <button onClick={() => openEdit(p)} className="text-[hsl(var(--text-tertiary))] hover:text-foreground p-1" data-testid={`edit-project-${p.id}`}>
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => del(p.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`delete-project-${p.id}`}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-[hsl(var(--text-secondary))] mb-1.5">
                      <span>Progress</span>
                      <span className="tabular font-medium">{p.progress}%</span>
                    </div>
                    <Progress value={p.progress} className="h-1.5" />
                  </div>
                  <div className="mt-4 pt-4 border-t border-[hsl(var(--border-light))] flex items-center justify-between text-xs text-[hsl(var(--text-secondary))]">
                    <span>Expected</span>
                    <span className="text-foreground font-medium">{formatDate(p.expected_completion)}</span>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
