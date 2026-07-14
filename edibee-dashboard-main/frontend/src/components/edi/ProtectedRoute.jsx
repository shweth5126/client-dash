import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading || user === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-sm text-[hsl(var(--text-secondary))]">Loading...</div>
      </div>
    );
  }
  if (user === false) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "team") return <Navigate to="/team" replace />;
    return <Navigate to="/app" replace />;
  }
  return children;
}

export function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading || user === null)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-sm text-[hsl(var(--text-secondary))]">Loading...</div>
      </div>
    );
  if (user === false) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.role === "team") return <Navigate to="/team" replace />;
  return <Navigate to="/app" replace />;
}
