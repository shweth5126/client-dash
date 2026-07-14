import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";

const TEAM_PERMS = [
  "view_clients", "edit_clients", "view_deliverables", "create_deliverables", "edit_deliverables",
  "delete_deliverables", "upload_drive_links", "upload_scripts", "upload_graphics",
  "manage_calendar", "view_reports", "edit_reports", "view_analytics", "edit_analytics",
  "upload_invoices",
];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "", role: "team", team_role: "editor",
    permissions: [], assigned_client_ids: [], client_id: "",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/users").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([u, c]) => { setUsers(u); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (payload.role !== "client") payload.client_id = null;
      if (payload.role !== "team") { payload.team_role = null; payload.permissions = []; payload.assigned_client_ids = []; }
      await api.post("/users", payload);
      toast.success("User created");
      setDialog(false);
      setForm({ name: "", email: "", password: "", role: "team", team_role: "editor", permissions: [], assigned_client_ids: [], client_id: "" });
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed");
    }
  };

  const del = async (id) => {
    if (!confirm("Delete this user?")) return;
    await api.delete(`/users/${id}`);
    toast.success("Deleted");
    load();
  };

  const toggleUserPerm = async (u, perm) => {
    const next = (u.permissions || []).includes(perm)
      ? u.permissions.filter((p) => p !== perm)
      : [...(u.permissions || []), perm];
    await api.patch(`/users/${u.id}`, { permissions: next });
    load();
  };

  return (
    <div>
      <PageHeader
        title="Users & Permissions"
        subtitle="Manage admins, team members and client accounts. Permissions are fully configurable."
        testId="admin-users-header"
        actions={
          <Dialog open={dialog} onOpenChange={setDialog}>
            <DialogTrigger asChild>
              <Button className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-user-btn">
                <Plus size={16} className="mr-1.5" /> New user
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl max-w-lg">
              <DialogHeader><DialogTitle>Create user</DialogTitle></DialogHeader>
              <form onSubmit={create} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                  <div><Label className="text-xs">Email</Label><Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                  <div><Label className="text-xs">Password</Label><Input required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                  <div>
                    <Label className="text-xs">Role</Label>
                    <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="team">Team</SelectItem>
                        <SelectItem value="client">Client</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {form.role === "team" && (
                  <div>
                    <Label className="text-xs">Team role</Label>
                    <Input value={form.team_role} onChange={(e) => setForm({ ...form, team_role: e.target.value })} className="mt-1.5 rounded-xl" />
                  </div>
                )}
                {form.role === "client" && (
                  <div>
                    <Label className="text-xs">Linked client</Label>
                    <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <DialogFooter><Button type="submit" className="bg-foreground text-white hover:bg-foreground/90">Create user</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <Skeleton className="h-96" /> : (
        <div className="space-y-6">
          {["admin", "team", "client"].map((role) => {
            const list = users.filter((u) => u.role === role);
            if (list.length === 0) return null;
            return (
              <Card key={role}>
                <div className="px-6 py-4 border-b border-[hsl(var(--border-light))] flex items-center justify-between">
                  <h3 className="text-sm font-semibold capitalize">{role === "team" ? "Team members" : role + "s"}</h3>
                  <span className="text-xs text-[hsl(var(--text-secondary))]">{list.length} {list.length === 1 ? "user" : "users"}</span>
                </div>
                <div className="divide-y divide-[hsl(var(--border-light))]">
                  {list.map((u) => (
                    <div key={u.id} className="px-6 py-4" data-testid={`user-row-${u.id}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">{u.name}</div>
                          <div className="text-xs text-[hsl(var(--text-secondary))]">{u.email} {u.team_role ? `· ${u.team_role}` : ""}</div>
                        </div>
                        <button onClick={() => del(u.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`delete-user-${u.id}`}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {u.role === "team" && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {TEAM_PERMS.map((perm) => {
                            const on = (u.permissions || []).includes(perm);
                            return (
                              <button
                                key={perm}
                                onClick={() => toggleUserPerm(u, perm)}
                                className={`text-xs px-2 py-0.5 rounded-full border transition ${on ? "bg-honey-light border-honey/30 text-foreground" : "bg-white border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] hover:border-foreground"}`}
                                data-testid={`user-perm-${u.id}-${perm}`}
                              >
                                {perm.replace(/_/g, " ")}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
