import { AlertCircle, Check, LoaderCircle } from "lucide-react";

export function Button({ children, variant = "primary", className = "", type = "button", ...props }) {
  const styles = {
    primary: "bg-ink text-white hover:bg-ink/90",
    secondary: "border border-line bg-white text-ink hover:border-ink/30 hover:bg-stone-50",
    accent: "bg-lime text-ink hover:bg-lime/80",
    ghost: "text-muted hover:bg-stone-100 hover:text-ink",
    danger: "bg-rose-50 text-rose-700 hover:bg-rose-100",
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-muted">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Notice({ children, variant = "error", className = "" }) {
  const tone = variant === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800";
  return (
    <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${tone} ${className}`} role="status">
      {variant === "success" ? <Check size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}

export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted" role="status">
      <LoaderCircle size={20} className="animate-spin text-ink" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 shrink-0" size={20} />
        <div className="flex-1">
          <h2 className="font-semibold">We couldn’t load this right now</h2>
          <p className="mt-1 text-sm leading-6">{error?.message || "Something went wrong while loading this page."}</p>
          {onRetry && <Button variant="secondary" className="mt-4 !border-rose-200 !bg-white !text-rose-900" onClick={onRetry}>Try again</Button>}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white/70 px-6 py-12 text-center">
      <div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-lime/50 text-ink"><span className="text-xl">✳</span></div>
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
