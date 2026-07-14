import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Package,
  FolderKanban,
  CalendarDays,
  BarChart3,
  Receipt,
  FileText,
  Sparkles,
  Image,
  Settings,
  ShieldCheck,
  LogOut,
  ChevronDown,
  UserCircle,
  Menu,
  X,
  Folder,
} from "lucide-react";
import { useState, useMemo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const NAV_BY_ROLE = {
  admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin/clients", label: "Clients", icon: Users },
    { to: "/admin/projects", label: "Projects", icon: FolderKanban },
    { to: "/admin/deliverables", label: "Deliverables", icon: Folder },
    { to: "/admin/calendar", label: "Calendar", icon: CalendarDays },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/admin/invoices", label: "Invoices", icon: Receipt },
    { to: "/admin/reports", label: "Reports", icon: FileText },
    { to: "/admin/meta-ads", label: "Meta Ads", icon: Sparkles },
    { to: "/admin/brand-assets", label: "Brand Assets", icon: Image },
    { to: "/admin/packages", label: "Packages", icon: Package },
    { to: "/admin/users", label: "Users", icon: ShieldCheck },
    { to: "/admin/settings", label: "Settings", icon: Settings },
  ],
  team: [
    { to: "/team", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/team/clients", label: "Assigned Clients", icon: Users },
    { to: "/team/deliverables", label: "Deliverables", icon: Folder },
    { to: "/team/calendar", label: "Calendar", icon: CalendarDays },
  ],
  // Client nav is computed dynamically based on package + client type
};

function clientNavFor(user) {
  const isCreator = user?.client?.client_type === "creator";
  const perms = user?.package?.permissions || [];
  const items = [
    { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/app/projects", label: "Projects", icon: FolderKanban },
    { to: "/app/deliverables", label: "Deliverables", icon: Folder },
    { to: "/app/calendar", label: "Content Calendar", icon: CalendarDays },
    { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/app/invoices", label: "Invoices", icon: Receipt },
    { to: "/app/reports", label: "Reports", icon: FileText },
  ];
  if (perms.includes("meta_ads")) {
    items.push({ to: "/app/meta-ads", label: "Meta Ads", icon: Sparkles });
  }
  // Brand assets — Creators see an empty-state version. Admin chose to keep it visible for both.
  items.push({ to: "/app/brand-assets", label: "Brand Assets", icon: Image });
  items.push({ to: "/app/profile", label: "Profile", icon: UserCircle });
  return items;
}

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = useMemo(() => {
    if (!user) return [];
    if (user.role === "client") return clientNavFor(user);
    return NAV_BY_ROLE[user.role] || [];
  }, [user]);

  const initials = (user?.name || user?.email || "?")
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const Sidebar = (
    <aside
      className="h-screen w-64 bg-[hsl(var(--bg-secondary))] border-r border-[hsl(var(--border))] flex flex-col fixed top-0 left-0 z-40"
      data-testid="app-sidebar"
    >
      <div className="px-6 pt-7 pb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5" data-testid="brand-link">
          <div className="w-8 h-8 rounded-xl bg-foreground flex items-center justify-center">
            <span className="text-honey text-base font-bold leading-none">e</span>
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight">Edibee</div>
            <div className="text-[10px] text-[hsl(var(--text-secondary))] uppercase tracking-widest">
              {user?.role === "admin" ? "Admin" : user?.role === "team" ? "Team" : "Client"}
            </div>
          </div>
        </Link>
        <button
          className="md:hidden p-1.5 rounded-lg hover:bg-[hsl(var(--bg-tertiary))]"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          data-testid="sidebar-close-btn"
        >
          <X size={18} />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-2 scrollbar-thin">
        <ul className="space-y-1">
          {nav.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn("side-item", isActive && "active")
                }
                onClick={() => setMobileOpen(false)}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <item.icon size={16} strokeWidth={1.75} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-[hsl(var(--border))] p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[hsl(var(--bg-tertiary))] transition"
              data-testid="user-menu-trigger"
            >
              <div className="w-9 h-9 rounded-full bg-foreground text-white flex items-center justify-center text-xs font-semibold">
                {initials}
              </div>
              <div className="flex-1 text-left leading-tight overflow-hidden">
                <div className="text-sm font-medium truncate">{user?.name}</div>
                <div className="text-[11px] text-[hsl(var(--text-secondary))] truncate">
                  {user?.email}
                </div>
              </div>
              <ChevronDown size={14} className="text-[hsl(var(--text-secondary))]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl">
            <DropdownMenuLabel>My account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {user?.role === "client" && (
              <DropdownMenuItem asChild>
                <Link to="/app/profile" data-testid="menu-profile">Profile</Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={logout} data-testid="menu-logout">
              <LogOut size={14} className="mr-2" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-white">
      <div className="hidden md:block">{Sidebar}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0">{Sidebar}</div>
        </div>
      )}

      <div className="md:ml-64">
        <header
          className="h-16 sticky top-0 z-30 border-b border-[hsl(var(--border))] bg-white/80 backdrop-blur-md flex items-center px-4 sm:px-8 gap-3"
          data-testid="app-header"
        >
          <button
            className="md:hidden p-2 rounded-lg hover:bg-[hsl(var(--bg-tertiary))]"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            data-testid="sidebar-open-btn"
          >
            <Menu size={18} />
          </button>
          <div className="flex-1 text-sm font-medium text-[hsl(var(--text-secondary))]">
            {nav.find((n) => n.to === location.pathname)?.label || ""}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {user?.role === "client" && user?.package && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-honey-light text-honey border border-honey/20 text-xs font-medium">
                {user.package.name}
              </span>
            )}
          </div>
        </header>
        <main className="p-4 sm:p-8 fade-in" data-testid="app-main">
          {children}
        </main>
      </div>
    </div>
  );
}
