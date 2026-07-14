import { useEffect, useState } from "react";
import api from "@/lib/api";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/settings").then((r) => setSettings(r.data || {})).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    await api.patch("/settings", settings);
    toast.success("Settings saved");
  };

  if (loading) return <Skeleton className="h-96" />;

  const Field = ({ k, label, type = "text" }) => (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={settings[k] || ""}
        onChange={(e) => setSettings({ ...settings, [k]: type === "number" ? Number(e.target.value) : e.target.value })}
        className="mt-1.5 rounded-xl"
        data-testid={`setting-${k}`}
      />
    </div>
  );

  return (
    <div>
      <PageHeader title="Settings" subtitle="Everything configurable about your agency." testId="admin-settings-header" actions={<Button onClick={save} className="bg-foreground text-white hover:bg-foreground/90 rounded-xl" data-testid="save-settings">Save changes</Button>} />
      <Card>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field k="company_name" label="Company name" />
            <Field k="support_email" label="Support email" />
            <Field k="support_phone" label="Support phone" />
            <Field k="accent_color" label="Accent color (hex)" />
            <Field k="currency" label="Currency" />
            <Field k="gst_percentage" label="GST %" type="number" />
            <Field k="invoice_prefix" label="Invoice prefix" />
            <Field k="invoice_format" label="Invoice number format" />
            <div className="md:col-span-2"><Field k="footer_text" label="Footer text" /></div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
