import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@edibee.in", password: "admin123" },
  { label: "Business Client", email: "client@aurora.in", password: "client123" },
  { label: "Creator Client", email: "creator@arjun.in", password: "creator123" },
  { label: "Team — Editor", email: "editor@edibee.in", password: "team123" },
];

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (user && user !== false) {
    const dest =
      user.role === "admin" ? "/admin" : user.role === "team" ? "/team" : "/app";
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);
    if (result.ok) {
      toast.success(`Welcome back, ${result.user.name}`);
      const dest =
        result.user.role === "admin"
          ? "/admin"
          : result.user.role === "team"
            ? "/team"
            : "/app";
      navigate(dest, { replace: true });
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2 bg-white">
      {/* Left panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5 mb-12">
            <div className="w-9 h-9 rounded-xl bg-foreground flex items-center justify-center">
              <span className="text-honey text-lg font-bold leading-none">e</span>
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight">Edibee</div>
              <div className="text-[11px] text-[hsl(var(--text-secondary))] uppercase tracking-widest">
                Creative growth
              </div>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Welcome back.
          </h1>
          <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">
            Sign in to access your dashboard.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-10 space-y-5"
            data-testid="login-form"
          >
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))]">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.in"
                className="h-11 rounded-xl"
                data-testid="login-email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))]">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 rounded-xl"
                data-testid="login-password"
              />
            </div>

            {error && (
              <div
                className="rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm px-3 py-2"
                data-testid="login-error"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-foreground text-white hover:bg-foreground/90 font-medium"
              data-testid="login-submit"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : "Sign in"}
            </Button>
          </form>

          <div className="mt-10 pt-6 border-t border-[hsl(var(--border))]">
            <p className="text-xs uppercase tracking-widest text-[hsl(var(--text-secondary))] mb-3">
              Demo accounts
            </p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                  }}
                  className="w-full flex items-center justify-between text-left px-3 py-2 rounded-xl hover:bg-[hsl(var(--bg-tertiary))] transition"
                  data-testid={`demo-${acc.label.toLowerCase().replace(/\s+/g, "-").replace(/[—]/g, "")}`}
                >
                  <div>
                    <div className="text-sm font-medium">{acc.label}</div>
                    <div className="text-xs text-[hsl(var(--text-secondary))]">{acc.email}</div>
                  </div>
                  <span className="text-xs font-mono text-[hsl(var(--text-tertiary))]">
                    {acc.password}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right showcase panel */}
      <div className="hidden lg:flex relative bg-[hsl(var(--bg-secondary))] border-l border-[hsl(var(--border))] items-center justify-center p-10 overflow-hidden">
        <div className="absolute top-10 right-10 w-72 h-72 rounded-full bg-honey-light blur-3xl opacity-60" />
        <div className="relative max-w-md">
          <div className="edi-card p-8">
            <div className="flex items-center justify-between mb-6">
              <span className="edi-label">Monthly Reach</span>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                +24%
              </span>
            </div>
            <div className="edi-kpi text-5xl tracking-tight">1.84M</div>
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[hsl(var(--border-light))] pt-5">
              <div>
                <div className="text-xs text-[hsl(var(--text-secondary))]">Reels</div>
                <div className="edi-kpi text-lg mt-1">12</div>
              </div>
              <div>
                <div className="text-xs text-[hsl(var(--text-secondary))]">Views</div>
                <div className="edi-kpi text-lg mt-1">2.89M</div>
              </div>
              <div>
                <div className="text-xs text-[hsl(var(--text-secondary))]">ER</div>
                <div className="edi-kpi text-lg mt-1">7.84%</div>
              </div>
            </div>
          </div>
          <div className="edi-card mt-4 p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">Winter Menu Shoot</div>
                <div className="text-xs text-[hsl(var(--text-secondary))] mt-0.5">
                  Tomorrow · Aurora Coffee Co.
                </div>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Scheduled
              </span>
            </div>
          </div>
          <p className="mt-8 text-sm text-[hsl(var(--text-secondary))] leading-relaxed">
            The Edibee Dashboard gives every client transparent access to
            deliverables, analytics, invoices and growth — built for premium
            creative agencies.
          </p>
        </div>
      </div>
    </div>
  );
}
