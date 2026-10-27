import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "./ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export function RequireAuth() {
  const { user, isRestoring } = useAuth();
  const location = useLocation();

  if (isRestoring) return <LoadingState label="Restoring your account..." />;
  if (!user) return <Navigate to={`/auth?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`} replace />;
  return <Outlet />;
}

export function RequireRole({ roles }) {
  const { user, isRestoring } = useAuth();

  if (isRestoring) return <LoadingState label="Checking your account permissions..." />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/account" replace />;
  return <Outlet />;
}
