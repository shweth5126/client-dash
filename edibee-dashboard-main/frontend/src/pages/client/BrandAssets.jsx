import { useEffect, useState, useMemo } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/edi/PageHeader";
import { Card, CardBody } from "@/components/edi/EdiCard";
import { Skeleton } from "@/components/edi/Skeleton";
import { ExternalLink } from "lucide-react";

const CREATOR_MESSAGES = [
  "Looks like you're a creator. Brand assets aren't your thing yet.",
  "You're the brand. Your face, voice and content are your biggest assets.",
  "This page is taking a coffee break. Your assets will live here when your brand grows.",
  "We checked every folder. Still no logo. You're busy becoming one.",
  "No logos here. Only potential.",
  "Creators don't need brand guidelines. Focus on building your audience.",
];

export default function ClientBrandAssets() {
  const { user } = useAuth();
  const client = user?.client;
  const [assets, setAssets] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!client) return;
    api.get(`/brand-assets/${client.id}`).then((r) => setAssets(r.data)).finally(() => setLoading(false));
  }, [client]);

  const rotatingMessage = useMemo(
    () => CREATOR_MESSAGES[Math.floor(Math.random() * CREATOR_MESSAGES.length)],
    []
  );

  if (loading) return <><PageHeader title="Brand Assets" /><Skeleton className="h-96" /></>;

  if (client?.client_type === "creator") {
    return (
      <div>
        <PageHeader title="Brand Assets" testId="creator-brand-empty" />
        <Card>
          <CardBody className="!p-16 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-honey-light flex items-center justify-center mb-5">
              <span className="text-honey text-xl font-semibold">e</span>
            </div>
            <h3 className="text-xl font-semibold tracking-tight">No logos here. Only potential.</h3>
            <p className="mt-3 max-w-md text-sm text-[hsl(var(--text-secondary))] leading-relaxed">
              {rotatingMessage}
            </p>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (!assets) {
    return (
      <div>
        <PageHeader title="Brand Assets" />
        <Card>
          <CardBody className="text-sm text-[hsl(var(--text-secondary))]">
            Brand assets will appear here once added by your account manager.
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Brand Assets" subtitle="Your brand's source of truth, organized for quick access." testId="client-brand-assets-header" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <DriveCard label="Logo" link={assets.logo_link} />
        <DriveCard label="Brand Guidelines" link={assets.guidelines_link} />
        <DriveCard label="Asset Folder" link={assets.assets_folder} />
        <DriveCard label="Raw Files" link={assets.raw_files_folder} />
        <DriveCard label="Product Photos" link={assets.product_photos_folder} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Brand colors</h3>
            <div className="grid grid-cols-3 gap-4">
              {(assets.colors || []).map((c) => (
                <div key={c.hex} className="rounded-2xl border border-[hsl(var(--border))] overflow-hidden">
                  <div className="aspect-square" style={{ background: c.hex }} />
                  <div className="p-3">
                    <div className="text-sm font-medium">{c.name}</div>
                    <div className="text-xs font-mono text-[hsl(var(--text-secondary))]">{c.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="text-base font-semibold mb-5">Fonts</h3>
            <div className="space-y-3">
              {(assets.fonts || []).map((f) => (
                <div key={f.name} className="flex items-center justify-between py-2 border-b border-[hsl(var(--border-light))] last:border-0">
                  <div>
                    <div className="text-sm font-medium">{f.name}</div>
                    <div className="text-xs text-[hsl(var(--text-secondary))]">{f.weight}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function DriveCard({ label, link }) {
  if (!link) return null;
  return (
    <Card>
      <CardBody>
        <div className="edi-label mb-3">{label}</div>
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-honey hover:underline" data-testid={`brand-${label.toLowerCase().replace(/\s+/g, "-")}`}>
          Open in Drive <ExternalLink size={13} />
        </a>
      </CardBody>
    </Card>
  );
}
