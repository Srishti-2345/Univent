import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import { RequireAuth, RequireRole } from "./components/RouteAccess.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import AuditLogPage from "./pages/AuditLogPage.jsx";
import AdminDashboardPage from "./pages/AdminDashboardPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import CheckInPage from "./pages/CheckInPage.jsx";
import DiscoverPage from "./pages/DiscoverPage.jsx";
import EventDetailPage from "./pages/EventDetailPage.jsx";
import ClubsPage from "./pages/ClubsPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import ManageEventsPage from "./pages/ManageEventsPage.jsx";
import MyEventsPage from "./pages/MyEventsPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route index element={<LandingPage />} />
      <Route element={<AppShell />}>
        <Route path="explore" element={<DiscoverPage />} />
        <Route path="clubs" element={<ClubsPage />} />
        <Route path="events/:eventId" element={<EventDetailPage />} />
        <Route element={<RequireAuth />}>
          <Route path="account" element={<AccountPage />} />
          <Route path="my-events" element={<MyEventsPage />} />
          <Route path="check-in" element={<CheckInPage />} />
        </Route>
        <Route element={<RequireRole roles={["club_admin", "super_admin"]} />}>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="manage" element={<ManageEventsPage />} />
        </Route>
        <Route element={<RequireRole roles={["super_admin"]} />}>
          <Route path="audit-log" element={<AuditLogPage />} />
        </Route>
        <Route path="auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
