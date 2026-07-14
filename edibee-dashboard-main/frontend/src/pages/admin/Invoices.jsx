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
import { Plus, Upload, FileDown, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/format";
import { downloadAuthFile } from "@/lib/download";

export default function AdminInvoices() {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({
    client_id: "", invoice_number: "", invoice_date: new Date().toISOString().slice(0, 10),
    due_date: "", amount: 0, gst: 0, status: "pending", notes: "",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get("/invoices").then((r) => r.data),
      api.get("/clients").then((r) => r.data),
    ]).then(([d, c]) => { setItems(d); setClients(c); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/invoices", form);
      toast.success("Invoice created");
      setDialog(false);
      load();
    } catch { toast.error("Failed"); }
  };

  const upload = async (id, file) => {
    const fd = new FormData();
    fd.append("file", file);
    await api.post(`/invoices/${id}/upload`, fd, { headers: { "Content-Type": "multipart/form-data" } });
    toast.success("PDF uploaded");
    load();
  };

  const del = async (id) => {
    if (!confirm("Delete invoice?")) return;
    await api.delete(`/invoices/${id}`);
    load();
  };

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="Manage and upload monthly invoices for every client."
        testId="admin-invoices-header"
        actions={
          <Dialog open={dialog} onOpenChange={setDialog}>
            <DialogTrigger asChild>
              <Button className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="add-invoice-btn"><Plus size={16} className="mr-1.5" /> New invoice</Button>
            </DialogTrigger>
            <DialogContent className="rounded-2xl">
              <DialogHeader><DialogTitle>Create invoice</DialogTitle></DialogHeader>
              <form onSubmit={create} className="space-y-3">
                <div>
                  <Label className="text-xs">Client</Label>
                  <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })} required>
                    <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Invoice number</Label><Input required value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                  <div><Label className="text-xs">Amount (INR)</Label><Input type="number" required value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) })} className="mt-1.5 rounded-xl" /></div>
                  <div><Label className="text-xs">Issue date</Label><Input type="date" required value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                  <div><Label className="text-xs">Due date</Label><Input type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="mt-1.5 rounded-xl" /></div>
                  <div>
                    <Label className="text-xs">Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger className="mt-1.5 rounded-xl"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter><Button type="submit" className="bg-foreground text-white hover:bg-foreground/90">Create</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <Skeleton className="h-96" /> : items.length === 0 ? (
        <EmptyState title="No invoices yet" description="Create your first invoice to bill a client." />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
                <tr>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Number</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Client</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Amount</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Date</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Due</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Status</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((inv) => {
                  const client = clients.find((c) => c.id === inv.client_id);
                  return (
                    <tr key={inv.id} className="border-b border-[hsl(var(--border-light))] hover:bg-[hsl(var(--bg-secondary))]" data-testid={`invoice-row-${inv.id}`}>
                      <td className="px-6 py-4 text-sm font-mono">{inv.invoice_number}</td>
                      <td className="px-6 py-4 text-sm">{client?.business_name || "—"}</td>
                      <td className="px-6 py-4 text-sm font-medium tabular">{formatCurrency(inv.amount)}</td>
                      <td className="px-6 py-4 text-sm">{formatDate(inv.invoice_date)}</td>
                      <td className="px-6 py-4 text-sm">{formatDate(inv.due_date)}</td>
                      <td className="px-6 py-4"><StatusBadge status={inv.status} /></td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center gap-3 justify-end">
                          <label className="text-xs text-honey hover:underline cursor-pointer inline-flex items-center gap-1" data-testid={`upload-pdf-${inv.id}`}>
                            <Upload size={12} /> Upload PDF
                            <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files[0] && upload(inv.id, e.target.files[0])} />
                          </label>
                          {inv.pdf_key && (
                            <button
                              onClick={() => downloadAuthFile(`/invoices/${inv.id}/download`, `${inv.invoice_number}.pdf`)}
                              className="text-xs text-foreground hover:underline inline-flex items-center gap-1"
                              data-testid={`download-pdf-${inv.id}`}
                            >
                              <FileDown size={12} /> Download
                            </button>
                          )}
                          <button onClick={() => del(inv.id)} className="text-[hsl(var(--text-tertiary))] hover:text-red-600 p-1" data-testid={`delete-invoice-${inv.id}`}>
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
