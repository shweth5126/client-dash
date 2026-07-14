import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { EmptyState } from "@/components/edi/EmptyState";
import { StatusBadge } from "@/components/edi/StatusBadge";
import { formatDate } from "@/lib/format";
import { Camera, Edit3, Calendar as CalIcon, Megaphone, Send, ClipboardList } from "lucide-react";

const ICONS = {
  shoot: Camera, editing: Edit3, meeting: CalIcon, campaign: Megaphone, posting: Send, task: ClipboardList,
};

export default function ClientCalendar() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/calendar").then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  const grouped = items.reduce((acc, ev) => {
    acc[ev.date] = acc[ev.date] || [];
    acc[ev.date].push(ev);
    return acc;
  }, {});
  const dates = Object.keys(grouped).sort();

  return (
    <div>
      <PageHeader title="Content Calendar" subtitle="Shoots, posting days, meetings and campaigns scheduled for you." testId="client-calendar-header" />
      {loading ? <Skeleton className="h-96" /> : dates.length === 0 ? (
        <EmptyState title="No scheduled events" description="Once shoots, posts and campaigns are planned, they appear here." />
      ) : (
        <div className="space-y-6">
          {dates.map((date) => (
            <div key={date}>
              <div className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))] mb-3">{formatDate(date)}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grouped[date].map((ev) => {
                  const Icon = ICONS[ev.type] || CalIcon;
                  return (
                    <Card key={ev.id} data-testid={`calendar-event-${ev.id}`}>
                      <CardBody className="!p-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-honey-light flex items-center justify-center text-honey">
                            <Icon size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{ev.title}</div>
                            <div className="text-xs text-[hsl(var(--text-secondary))] capitalize">{ev.type}</div>
                          </div>
                          <StatusBadge status={ev.status} />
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
