import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute, RoleRedirect } from "@/components/edi/ProtectedRoute";
import { AppShell } from "@/components/edi/AppShell";

import Login from "@/pages/Login";

// Admin pages
import AdminDashboard from "@/pages/admin/Dashboard";
import AdminClients from "@/pages/admin/Clients";
import AdminClientDetail from "@/pages/admin/ClientDetail";
import AdminPackages from "@/pages/admin/Packages";
import AdminUsers from "@/pages/admin/Users";
import AdminSettings from "@/pages/admin/Settings";
import AdminDeliverables from "@/pages/admin/Deliverables";
import AdminInvoices from "@/pages/admin/Invoices";
import AdminProjects from "@/pages/admin/Projects";
import AdminCalendar from "@/pages/admin/Calendar";
import AdminReports from "@/pages/admin/Reports";
import AdminAnalytics from "@/pages/admin/Analytics";
import AdminMetaAds from "@/pages/admin/MetaAds";
import AdminBrandAssets from "@/pages/admin/BrandAssets";

// Client pages
import ClientOverview from "@/pages/client/Overview";
import ClientProjects from "@/pages/client/Projects";
import ClientDeliverables from "@/pages/client/Deliverables";
import ClientCalendar from "@/pages/client/Calendar";
import ClientAnalytics from "@/pages/client/Analytics";
import ClientInvoices from "@/pages/client/Invoices";
import ClientReports from "@/pages/client/Reports";
import ClientMetaAds from "@/pages/client/MetaAds";
import ClientBrandAssets from "@/pages/client/BrandAssets";
import ClientProfile from "@/pages/client/Profile";

// Team pages
import TeamDashboard from "@/pages/team/Dashboard";
import TeamClients from "@/pages/team/Clients";

function Shell({ children }) {
  return <AppShell>{children}</AppShell>;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoleRedirect />} />
          <Route path="/login" element={<Login />} />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["admin"]}>
                <Shell><AdminDashboard /></Shell>
              </ProtectedRoute>
            }
          />
          <Route path="/admin/clients" element={<ProtectedRoute roles={["admin"]}><Shell><AdminClients /></Shell></ProtectedRoute>} />
          <Route path="/admin/clients/:id" element={<ProtectedRoute roles={["admin"]}><Shell><AdminClientDetail /></Shell></ProtectedRoute>} />
          <Route path="/admin/projects" element={<ProtectedRoute roles={["admin"]}><Shell><AdminProjects /></Shell></ProtectedRoute>} />
          <Route path="/admin/deliverables" element={<ProtectedRoute roles={["admin"]}><Shell><AdminDeliverables /></Shell></ProtectedRoute>} />
          <Route path="/admin/calendar" element={<ProtectedRoute roles={["admin"]}><Shell><AdminCalendar /></Shell></ProtectedRoute>} />
          <Route path="/admin/invoices" element={<ProtectedRoute roles={["admin"]}><Shell><AdminInvoices /></Shell></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute roles={["admin"]}><Shell><AdminAnalytics /></Shell></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={["admin"]}><Shell><AdminReports /></Shell></ProtectedRoute>} />
          <Route path="/admin/meta-ads" element={<ProtectedRoute roles={["admin"]}><Shell><AdminMetaAds /></Shell></ProtectedRoute>} />
          <Route path="/admin/brand-assets" element={<ProtectedRoute roles={["admin"]}><Shell><AdminBrandAssets /></Shell></ProtectedRoute>} />
          <Route path="/admin/packages" element={<ProtectedRoute roles={["admin"]}><Shell><AdminPackages /></Shell></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={["admin"]}><Shell><AdminUsers /></Shell></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute roles={["admin"]}><Shell><AdminSettings /></Shell></ProtectedRoute>} />

          {/* Client */}
          <Route path="/app" element={<ProtectedRoute roles={["client"]}><Shell><ClientOverview /></Shell></ProtectedRoute>} />
          <Route path="/app/projects" element={<ProtectedRoute roles={["client"]}><Shell><ClientProjects /></Shell></ProtectedRoute>} />
          <Route path="/app/deliverables" element={<ProtectedRoute roles={["client"]}><Shell><ClientDeliverables /></Shell></ProtectedRoute>} />
          <Route path="/app/calendar" element={<ProtectedRoute roles={["client"]}><Shell><ClientCalendar /></Shell></ProtectedRoute>} />
          <Route path="/app/analytics" element={<ProtectedRoute roles={["client"]}><Shell><ClientAnalytics /></Shell></ProtectedRoute>} />
          <Route path="/app/invoices" element={<ProtectedRoute roles={["client"]}><Shell><ClientInvoices /></Shell></ProtectedRoute>} />
          <Route path="/app/reports" element={<ProtectedRoute roles={["client"]}><Shell><ClientReports /></Shell></ProtectedRoute>} />
          <Route path="/app/meta-ads" element={<ProtectedRoute roles={["client"]}><Shell><ClientMetaAds /></Shell></ProtectedRoute>} />
          <Route path="/app/brand-assets" element={<ProtectedRoute roles={["client"]}><Shell><ClientBrandAssets /></Shell></ProtectedRoute>} />
          <Route path="/app/profile" element={<ProtectedRoute roles={["client"]}><Shell><ClientProfile /></Shell></ProtectedRoute>} />

          {/* Team */}
          <Route path="/team" element={<ProtectedRoute roles={["team"]}><Shell><TeamDashboard /></Shell></ProtectedRoute>} />
          <Route path="/team/clients" element={<ProtectedRoute roles={["team"]}><Shell><TeamClients /></Shell></ProtectedRoute>} />
          <Route path="/team/deliverables" element={<ProtectedRoute roles={["team"]}><Shell><AdminDeliverables /></Shell></ProtectedRoute>} />
          <Route path="/team/calendar" element={<ProtectedRoute roles={["team"]}><Shell><AdminCalendar /></Shell></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </AuthProvider>
  );
}

export default App;
