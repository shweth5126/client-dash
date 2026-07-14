import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card } from "@/components/edi/EdiCard";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { EmptyState } from "@/components/edi/EmptyState";
import { Skeleton } from "@/components/edi/Skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Search, ChevronRight, Building2, Sparkles } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";

export default function AdminClients() {
  const [clients, setClients] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({
    business_name: "", owner_name: "", email: "", phone: "",
    client_type: "business", package_id: "",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/clients").then((r) => r.data),
      api.get("/packages").then((r) => r.data),
    ]).then(([c, p]) => {
      setClients(c); setPackages(p);
    }).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post("/clients", form);
      toast.success("Client created");
      setDialog(false);
      setForm({ business_name: "", owner_name: "", email: "", phone: "", client_type: "business", package_id: "" });
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to create");
    }
  };

  const filtered = clients.filter(
    (c) =>
      !q ||
      c.business_name.toLowerCase().includes(q.toLowerCase()) ||
      c.owner_name.toLowerCase().includes(q.toLowerCase()) ||
      c.email.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Every client managed by Edibee — business and creator."
        testId="admin-clients-header"
        actions={
          <Dialog open={dialog} onOpenChange={setDialog}>
            <DialogTrigger asChild>
              <Button className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-client-btn">
                <Plus size={16} className="mr-1.5" /> New client
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl" data-testid="create-client-dialog">
              <DialogHeader>
                <DialogTitle>Create new client</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Business name</Label>
                    <Input data-testid="new-client-business" required value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="mt-1.5 rounded-xl" />
                  </div>
                  <div>
                    <Label className="text-xs">Owner name</Label>
                    <Input data-testid="new-client-owner" required value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} className="mt-1.5 rounded-xl" />
                  </div>
                  <div>
                    <Label className="text-xs">Email</Label>
                    <Input data-testid="new-client-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1.5 rounded-xl" />
                  </div>
                  <div>
                    <Label className="text-xs">Phone</Label>
                    <Input data-testid="new-client-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1.5 rounded-xl" />
                  </div>
                  <div>
                    <Label className="text-xs">Type</Label>
                    <Select value={form.client_type} onValueChange={(v) => setForm({ ...form, client_type: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="business">Business</SelectItem>
                        <SelectItem value="creator">Creator</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Package</Label>
                    <Select value={form.package_id} onValueChange={(v) => setForm({ ...form, package_id: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select package" /></SelectTrigger>
                      <SelectContent>
                        {packages.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialog(false)}>Cancel</Button>
                  <Button type="submit" className="bg-foreground text-white hover:bg-foreground/90" data-testid="submit-create-client">Create client</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="mb-6 flex items-center gap-2 max-w-md">
        <div className="flex-1 flex items-center gap-2 px-3 h-10 rounded-xl bg-white border border-[hsl(var(--border))]">
          <Search size={14} className="text-[hsl(var(--text-secondary))]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, owner, email..."
            className="flex-1 bg-transparent outline-none text-sm"
            data-testid="search-clients"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-96" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No clients found" description="Try adjusting your search or create your first client." />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
                <tr>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Client</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Type</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Package</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Renewal</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Status</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const pkg = packages.find((p) => p.id === c.package_id);
                  return (
                    <tr key={c.id} className="border-b border-[hsl(var(--border-light))] hover:bg-[hsl(var(--bg-secondary))] transition-colors" data-testid={`client-row-${c.id}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[hsl(var(--bg-tertiary))] flex items-center justify-center">
                            {c.client_type === "creator" ? <Sparkles size={15} /> : <Building2 size={15} />}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{c.business_name}</div>
                            <div className="text-xs text-[hsl(var(--text-secondary))]">{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm capitalize">{c.client_type}</td>
                      <td className="px-6 py-4 text-sm">{pkg?.name || "—"}</td>
                      <td className="px-6 py-4 text-sm">{formatDate(c.renewal_date)}</td>
                      <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                      <td className="px-6 py-4 text-right">
                        <Link to={`/admin/clients/${c.id}`} className="inline-flex items-center text-xs text-honey hover:underline" data-testid={`view-client-${c.id}`}>
                          View <ChevronRight size={14} />
                        </Link>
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
