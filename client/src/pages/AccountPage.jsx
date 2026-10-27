import { ArrowRight, BadgeCheck, CalendarDays, Check, CircleUserRound, KeyRound, LogOut, Mail, Shield, Sparkles, TicketCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Button, SectionHeading } from "../components/ui.jsx";

const roleDetails = {
  student: {
    label: "Student",
    description: "Discover campus events, save your place, and keep your check-in passes in one place.",
    icon: TicketCheck,
  },
  club_admin: {
    label: "Club administrator",
    description: "Manage events and attendee check-in for your assigned club.",
    icon: BadgeCheck,
  },
  super_admin: {
    label: "Super administrator",
    description: "Platform-level access to manage events and oversee campus activity.",
    icon: Shield,
  },
};

export default function AccountPage() {
  const { user, logout } = useAuth();
  const details = roleDetails[user?.role] || roleDetails.student;
  const RoleIcon = details.icon;
  const isManager = ["club_admin", "super_admin"].includes(user?.role);

  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeading eyebrow="Your Univent account" title="Profile & access" description="Your account is authenticated by the server. Your role determines which event tools are available." />

      <section className="overflow-hidden rounded-[1.8rem] border border-line bg-white">
        <div className="flex flex-col gap-5 bg-[#eef1e8] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="grid size-16 shrink-0 place-items-center rounded-[1.4rem] bg-ink font-display text-2xl font-bold text-lime">
            {user?.name?.trim()?.slice(0, 1)?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-muted">Signed in as</p>
            <h2 className="mt-1 truncate font-display text-2xl font-semibold text-ink">{user?.name || "Univent user"}</h2>
            <p className="mt-1 truncate text-sm text-muted">{user?.email}</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-ink">
            <RoleIcon size={15} />{details.label}
          </span>
        </div>

        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_.85fr]">
          <div>
            <h3 className="font-display text-xl font-semibold">Your role</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{details.description}</p>
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-ink"><KeyRound size={17} /></span>
              <div>
                <p className="text-sm font-semibold">Role-based access</p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Your role comes from your server account. New signups are students. Administrator access must be assigned by a super administrator.
                </p>
              </div>
            </div>
            {user?.role === "club_admin" && user?.clubId && (
              <div className="mt-3 flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-ink"><Sparkles size={17} /></span>
                <div>
                  <p className="text-sm font-semibold">Assigned club</p>
                  <p className="mt-1 break-all font-mono text-xs text-muted">{user.clubId}</p>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-display text-xl font-semibold">Account details</h3>
            <div className="mt-4 divide-y divide-line rounded-2xl border border-line px-4">
              <ProfileRow icon={<CircleUserRound size={17} />} label="Name" value={user?.name || "—"} />
              <ProfileRow icon={<Mail size={17} />} label="Email" value={user?.email || "—"} />
              <ProfileRow icon={<Shield size={17} />} label="Server role" value={user?.role || "student"} />
              {user?.rollNumber && <ProfileRow icon={<Check size={17} />} label="Student ID" value={user.rollNumber} />}
              <ProfileRow icon={<KeyRound size={17} />} label="User ID" value={user?.id || user?._id || "—"} />
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-[1.8rem] border border-line bg-white p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.17em] text-muted">Your next step</p>
        <h3 className="mt-2 font-display text-2xl font-semibold">{isManager ? "Your event team tools are ready." : "Find something you’re excited to show up for."}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          {isManager
            ? "Create and publish events, review registrations, and manage check-in from your role-specific dashboard."
            : "Explore campus clubs and events. Register for an event to get your check-in pass."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {isManager ? (
            <>
              <Link to="/manage"><Button><CalendarDays size={16} />Manage events</Button></Link>
              <Link to="/check-in"><Button variant="secondary"><Check size={16} />Check-in desk</Button></Link>
            </>
          ) : (
            <>
              <Link to="/clubs"><Button><Sparkles size={16} />Explore clubs</Button></Link>
              <Link to="/my-events"><Button variant="secondary"><TicketCheck size={16} />My events</Button></Link>
            </>
          )}
          <Button variant="ghost" onClick={logout}><LogOut size={16} />Sign out</Button>
          <Link to="/explore" className="inline-flex items-center gap-2 px-3 py-3 text-sm font-semibold text-muted hover:text-ink">Browse events <ArrowRight size={15} /></Link>
        </div>
      </section>
    </div>
  );
}

function ProfileRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-4">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted">{label}</p>
        <p className="mt-1 break-all text-sm font-medium text-ink">{value}</p>
      </div>
    </div>
  );
}
