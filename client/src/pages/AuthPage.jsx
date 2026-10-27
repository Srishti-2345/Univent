import { ArrowLeft, ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Button, Notice } from "../components/ui.jsx";

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, register, user } = useAuth();
  const [isRegister, setIsRegister] = useState(searchParams.get("mode") === "register");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const requestedPath = searchParams.get("next");
  const defaultPath = user && ["club_admin", "super_admin"].includes(user.role) ? "/dashboard" : "/account";
  const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : defaultPath;

  useEffect(() => {
    if (user) navigate(nextPath, { replace: true });
  }, [user, navigate, nextPath]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const signedInUser = isRegister
        ? await register(form)
        : await login({ email: form.email, password: form.password });
      navigate(
        requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
          ? requestedPath
          : (["club_admin", "super_admin"].includes(signedInUser.role) ? "/dashboard" : "/account"),
        { replace: true },
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft lg:min-h-[630px] lg:grid-cols-[1.05fr_.95fr]">
      <div className="auth-art relative hidden min-h-[630px] flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-ink/70 via-ink/15 to-lime-900/20" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-lime text-ink"><Sparkles size={22} /></span>
          <span className="font-display text-xl font-bold">univent</span>
        </div>
        <div className="relative max-w-md">
          <span className="mb-5 inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold backdrop-blur">Your next thing starts here</span>
          <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight">Campus is better when you show up.</h1>
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/80">Meet your people, try the thing, find your place. There’s more happening than you think.</p>
        </div>
        <p className="relative text-xs text-white/70">A little more campus, a little more you.</p>
      </div>

      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
        <Link to="/explore" className="mb-8 inline-flex w-fit items-center gap-2 text-xs font-semibold text-muted hover:text-ink"><ArrowLeft size={15} />Back to discover</Link>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-muted">{isRegister ? "Start somewhere" : "Welcome back"}</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">{isRegister ? "Find your people." : "Good to see you."}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{isRegister ? "Create your student account and get into the good stuff." : "Sign in to pick up right where campus left off."}</p>

        {error && <Notice className="mt-6">{error}</Notice>}

        <form onSubmit={submit} className="mt-7 space-y-4">
          {isRegister && (
            <label className="block text-sm font-medium text-ink">
              Your name
              <input required autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="form-input mt-2" placeholder="How should we call you?" />
            </label>
          )}
          <label className="block text-sm font-medium text-ink">
            Campus email
            <input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="form-input mt-2" placeholder="you@campus.edu" />
          </label>
          <label className="block text-sm font-medium text-ink">
            Password
            <span className="relative mt-2 block">
              <input required minLength={6} type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="form-input pr-12" placeholder="At least 6 characters" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
          <Button type="submit" disabled={busy} className="mt-2 w-full !justify-between">
            {busy ? "One moment..." : isRegister ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          {isRegister ? "Already have an account?" : "New around here?"}{" "}
          <button onClick={() => { setIsRegister(!isRegister); setError(""); }} className="font-semibold text-ink underline underline-offset-4">
            {isRegister ? "Sign in" : "Create an account"}
          </button>
        </p>

        <div className="mt-8 rounded-2xl bg-paper p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink">Your account is saved securely</p>
          <p className="mt-2 text-xs leading-5 text-muted">Sign-in and account creation use the Univent server. Event listings are sample campus data for now.</p>
        </div>
      </div>
    </div>
  );
}
