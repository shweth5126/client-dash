import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { formatDate } from "@/lib/format";
import { Camera, Edit3, Calendar as CalIcon, Megaphone, Send, ClipboardList, Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const ICONS = {
  shoot: Camera, editing: Edit3, meeting: CalIcon, campaign: Megaphone, posting: Send, task: ClipboardList,
};
const TYPES = ["shoot", "editing", "posting", "meeting", "campaign", "task"];
const EMPTY = {
  client_id: "", title: "", type: "shoot",
  date: new Date().toISOString().slice(0, 10),
  description: "", assigned_team: [], status: "scheduled",
};

export default function AdminCalendar() {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // doc | "new" | null
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/calendar").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([d, c]) => { setItems(d); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm(EMPTY); setEditing("new"); };
  const openEdit = (ev) => {
    setForm({
      client_id: ev.client_id, title: ev.title, type: ev.type,
      date: ev.date, description: ev.description || "",
      assigned_team: ev.assigned_team || [], status: ev.status || "scheduled",
    });
    setEditing(ev);
  };
  const close = () => setEditing(null);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing === "new") {
        await api.post("/calendar", form);
        toast.success("Event added");
      } else {
        await api.patch(`/calendar/${editing.id}`, form);
        toast.success("Event updated");
      }
      close();
      load();
    } catch { toast.error("Failed"); }
  };

  const del = async (id) => {
    if (!confirm("Delete event?")) return;
    await api.delete(`/calendar/${id}`);
    load();
  };

  const grouped = items.reduce((acc, ev) => {
    const date = ev.date || "";
    acc[date] = acc[date] || [];
    acc[date].push(ev);
    return acc;
  }, {});
  const dates = Object.keys(grouped).sort();

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Shoots, posting days, meetings and campaign launches."
        testId="admin-calendar-header"
        actions={
          <Button onClick={openCreate} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-event-btn">
            <Plus size={16} className="mr-1.5" /> New event
          </Button>
        }
      />

      <Dialog open={editing !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>{editing === "new" ? "Schedule event" : "Edit event"}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <Label className="text-xs">Client</Label>
              <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                <SelectTrigger className="mt-1.5 rounded-xl" data-testid="event-client"><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Title</Label>
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1.5 rounded-xl" data-testid="event-title" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Date</Label>
                <Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1.5 rounded-xl" data-testid="event-date" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 rounded-xl" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>Cancel</Button>
              <Button type="submit" className="bg-foreground text-white hover:bg-foreground/90" data-testid="submit-event">{editing === "new" ? "Add to calendar" : "Save changes"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {loading ? <Skeleton className="h-96" /> : dates.length === 0 ? (
        <EmptyState title="No events scheduled" description="Schedule shoots, meetings or campaigns to populate the calendar." />
      ) : (
        <div className="space-y-6">
          {dates.map((date) => (
            <div key={date}>
              <div className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))] mb-3">{formatDate(date)}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grouped[date].map((ev) => {
                  const Icon = ICONS[ev.type] || CalIcon;
                  const client = clients.find((c) => c.id === ev.client_id);
                  return (
                    <Card key={ev.id} data-testid={`calendar-event-${ev.id}`}>
                      <CardBody className="!p-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-honey-light flex items-center justify-center text-honey">
                            <Icon size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{ev.title}</div>
                            <div className="text-xs text-[hsl(var(--text-secondary))] truncate">{client?.business_name || "—"} · <span className="capitalize">{ev.type}</span></div>
                          </div>
                          <StatusBadge status={ev.status} />
                          <button onClick={() => openEdit(ev)} className="text-[hsl(var(--text-tertiary))] hover:text-foreground p-1 ml-1" data-testid={`edit-event-${ev.id}`}>
                            <Pencil size={13} />
                          </button>
                          <button onClick={() => del(ev.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`delete-event-${ev.id}`}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
