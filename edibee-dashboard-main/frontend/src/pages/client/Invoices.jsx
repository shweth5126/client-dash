import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { FileDown } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { downloadAuthFile } from "@/lib/download";

export default function ClientInvoices() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/invoices").then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  const pending = items.filter((i) => i.status === "pending" || i.status === "overdue");

  return (
    <div>
      <PageHeader title="Invoices" subtitle="Every invoice issued to you. Download anytime." testId="client-invoices-header" />

      {pending.length > 0 && (
        <Card className="mb-6 bg-amber-50/40 border-amber-200">
          <div className="px-6 py-4 flex items-center justify-between" data-testid="pending-banner">
            <div>
              <div className="text-sm font-medium">You have {pending.length} pending payment{pending.length > 1 ? "s" : ""}.</div>
              <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">Total {formatCurrency(pending.reduce((s, i) => s + (i.amount || 0), 0))}</div>
            </div>
          </div>
        </Card>
      )}

      {loading ? <Skeleton className="h-96" /> : items.length === 0 ? (
        <EmptyState title="No invoices yet" description="Invoices will appear here once issued." />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
                <tr>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Invoice</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Amount</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Date</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Due</th>
                  <th className="text-left text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))] px-6 py-4">Status</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((inv) => (
                  <tr key={inv.id} className="border-b border-[hsl(var(--border-light))] hover:bg-[hsl(var(--bg-secondary))]" data-testid={`invoice-${inv.id}`}>
                    <td className="px-6 py-4 text-sm font-mono">{inv.invoice_number}</td>
                    <td className="px-6 py-4 text-sm font-medium tabular">{formatCurrency(inv.amount)}</td>
                    <td className="px-6 py-4 text-sm">{formatDate(inv.invoice_date)}</td>
                    <td className="px-6 py-4 text-sm">{formatDate(inv.due_date)}</td>
                    <td className="px-6 py-4"><StatusBadge status={inv.status} /></td>
                    <td className="px-6 py-4 text-right">
                      {inv.pdf_key ? (
                        <button
                          onClick={() => downloadAuthFile(`/invoices/${inv.id}/download`, `${inv.invoice_number}.pdf`)}
                          className="text-xs text-honey inline-flex items-center gap-1 hover:underline"
                          data-testid={`download-invoice-${inv.id}`}
                        >
                          <FileDown size={12} /> Download
                        </button>
                      ) : (
                        <span className="text-xs text-[hsl(var(--text-tertiary))]">PDF pending</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
