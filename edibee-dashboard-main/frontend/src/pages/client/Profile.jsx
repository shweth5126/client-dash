import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { formatDate } from "@/lib/format";

export default function ClientProfile() {
  const { user } = useAuth();
  const client = user?.client || {};
  const pkg = user?.package;

  const fields = [
    ["Business name", client.business_name],
    ["Owner name", client.owner_name],
    ["Email", client.email],
    ["Phone", client.phone],
    ["Address", client.address],
    ["GST", client.gst],
    ["Client type", client.client_type],
    ["Package", pkg?.name],
    ["Renewal date", formatDate(client.renewal_date)],
    ["Account manager", client.account_manager],
    ["Member since", formatDate(client.member_since)],
    ["Status", client.status],
  ];

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account details. Contact us to make changes." testId="client-profile-header" />
      <Card>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
            {fields.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-[hsl(var(--border-light))]" data-testid={`profile-${label.toLowerCase().replace(/\s+/g, "-")}`}>
                <span className="text-xs text-[hsl(var(--text-secondary))] uppercase tracking-widest">{label}</span>
                <span className="text-sm font-medium capitalize">{value || "—"}</span>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
