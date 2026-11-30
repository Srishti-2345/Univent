import { CalendarDays, Compass, LayoutDashboard, LogOut, Menu, QrCode, Settings2, ShieldCheck, Sparkles, TicketCheck, UserRound, X } from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { to: "/explore", label: "Discover", icon: Compass },
  { to: "/clubs", label: "Explore clubs", icon: Sparkles },
  { to: "/my-events", label: "My events", icon: TicketCheck },
  { to: "/dashboard", label: "Admin dashboard", icon: LayoutDashboard, managersOnly: true },
  { to: "/account", label: "My profile", icon: UserRound, signedInOnly: true },
  { to: "/manage", label: "Manage events", icon: CalendarDays, managersOnly: true },
  { to: "/check-in", label: "Check-in desk", icon: QrCode, checkInAccess: true },
  { to: "/audit-log", label: "Audit log", icon: ShieldCheck, superAdminOnly: true },
];

export default function AppShell() {
  const { user, logout, sessionExpired, clearSessionExpired } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const visibleLinks = links.filter((link) => (
    (!link.managersOnly || ["club_admin", "super_admin"].includes(user?.role))
    && (!link.checkInAccess || ["club_admin", "super_admin"].includes(user?.role) || user?.isCheckInOperator)
    && (!link.signedInOnly || user)
    && (!link.superAdminOnly || user?.role === "super_admin")
  ));

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-line bg-white px-5 py-6 lg:flex">
        <NavLink to="/" className="mb-10 flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-2xl bg-ink text-lime"><Sparkles size={21} /></span>
          <span>
            <span className="block font-display text-xl font-bold tracking-tight">univent</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">campus, together</span>
          </span>
        </NavLink>
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Your campus</p>
        <nav className="space-y-1">
          {visibleLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
            >
              <Icon size={18} strokeWidth={1.8} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="mt-5 flex items-center gap-3 rounded-2xl px-2 py-3">
            <button onClick={() => navigate(user ? "/account" : "/auth")} className="avatar" aria-label={user ? "Open your profile" : "Sign in"}>{user ? user.name?.slice(0, 1).toUpperCase() : "U"}</button>
            <button onClick={() => navigate(user ? "/account" : "/auth")} className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-semibold">{user?.name || "Your campus account"}</p>
              <p className="truncate text-xs capitalize text-muted">{user?.role?.replace("_", " ") || "Guest"}</p>
            </button>
            {user ? (
              <button onClick={logout} title="Sign out" className="rounded-xl p-2 text-muted hover:bg-stone-100 hover:text-ink"><LogOut size={17} /></button>
            ) : (
              <button onClick={() => navigate("/auth")} title="Sign in" className="rounded-xl p-2 text-muted hover:bg-stone-100 hover:text-ink"><Settings2 size={17} /></button>
            )}
          </div>
        </div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4">
            <button onClick={() => setMenuOpen(true)} className="grid size-10 place-items-center rounded-full border border-line bg-white lg:hidden" aria-label="Open menu"><Menu size={19} /></button>
            <NavLink to="/" className="flex items-center gap-2 lg:hidden">
              <span className="grid size-9 place-items-center rounded-xl bg-ink text-lime"><Sparkles size={19} /></span>
              <span className="font-display text-lg font-bold">univent</span>
            </NavLink>
            <p className="hidden text-sm font-medium text-muted sm:block">
              {location.pathname === "/explore" ? "A little more campus, a little more you." : "Your campus, all in one place."}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <span className="rounded-full border border-lime-600/30 bg-lime/40 px-3.5 py-2 text-xs font-semibold text-ink">Sample events</span>
              {user ? (
                <button onClick={() => navigate("/account")} className="hidden rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-stone-50 sm:inline-flex">My profile</button>
              ) : (
                <button onClick={() => navigate("/auth")} className="hidden rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink/90 sm:inline-flex">Sign in</button>
              )}
            </div>
          </div>
        </header>

        {sessionExpired && (
          <div className="px-4 pt-4 sm:px-7 lg:px-10">
            <div className="mx-auto max-w-[1440px] rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Your session expired. Sign in again to continue.
              <button onClick={() => { clearSessionExpired(); navigate("/auth"); }} className="ml-2 font-bold underline underline-offset-2">Sign in</button>
            </div>
          </div>
        )}

        <main className="mx-auto min-h-[calc(100vh-72px)] max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-ink/30 lg:hidden" onClick={closeMenu}>
          <aside className="h-full w-[min(85vw,320px)] bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-8 flex items-center justify-between">
              <span className="font-display text-xl font-bold">univent</span>
              <button onClick={closeMenu} className="grid size-9 place-items-center rounded-full bg-stone-100" aria-label="Close menu"><X size={18} /></button>
            </div>
            <nav className="space-y-1">
              {visibleLinks.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
                  <Icon size={18} />{label}
                </NavLink>
              ))}
            </nav>
            <button onClick={() => { setMenuOpen(false); user ? logout() : navigate("/auth"); }} className="mt-8 w-full rounded-full border border-line px-4 py-3 text-sm font-semibold">
              {user ? "Sign out" : "Sign in"}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
