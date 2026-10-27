import { ArrowLeft, ArrowUpRight, Search, Sparkles, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { clubsApi } from "../api/client.js";
import { EmptyState, ErrorState, LoadingState, SectionHeading } from "../components/ui.jsx";

const photos = [
  "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=900&q=85",
];

const accentStyles = ["bg-[#f1e5d5]", "bg-[#e4ebdf]", "bg-[#ede5d7]", "bg-[#e0e9e9]"];

export default function ClubsPage() {
  const [clubs, setClubs] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    clubsApi.list()
      .then((response) => setClubs(response.data || []))
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filteredClubs = useMemo(() => clubs.filter((club) => (
    `${club.name} ${club.category || ""} ${club.description || ""}`.toLowerCase().includes(query.toLowerCase())
  )), [clubs, query]);

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} />Home</Link>
      <section className="clubs-hero relative mb-10 overflow-hidden rounded-[2rem] bg-ink px-6 py-10 text-white sm:px-10 sm:py-14">
        <div className="absolute -right-8 -top-20 size-64 rounded-full bg-lime/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.18em]"><Sparkles size={14} className="text-lime" />There’s a place for you here</p>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Find your people.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">Start with what you love. Follow what you’re curious about. Your campus community is closer than you think.</p>
          <label className="mt-6 flex max-w-lg items-center gap-3 rounded-full bg-white px-4 py-3 text-ink">
            <Search size={18} className="text-muted" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70" placeholder="Search clubs and interests" aria-label="Search clubs" />
          </label>
        </div>
      </section>

      <SectionHeading eyebrow="Your campus, your communities" title="Explore clubs" description="Every club is a door to something new. Have a look around." action={<span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-muted">{clubs.length} communities</span>} />

      {loading ? <LoadingState label="Finding campus clubs..." /> : error ? <ErrorState error={error} onRetry={load} /> : !filteredClubs.length ? (
        <EmptyState title="No clubs match that search." description="Try another interest or clear your search to see every community." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredClubs.map((club, index) => (
            <article key={club._id} className="group overflow-hidden rounded-[1.7rem] border border-line bg-white transition hover:-translate-y-1 hover:shadow-card">
              <div className={`relative h-52 overflow-hidden ${accentStyles[index % accentStyles.length]}`}>
                <img src={club.cover || photos[index % photos.length]} alt="" className="size-full object-cover transition duration-500 group-hover:scale-105" onError={(imageError) => { imageError.currentTarget.style.display = "none"; }} />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/55 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-ink">{club.category || "Campus community"}</span>
                <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-lime text-ink transition group-hover:rotate-45"><ArrowUpRight size={19} /></span>
              </div>
              <div className="p-5">
                <h2 className="font-display text-xl font-semibold">{club.name}</h2>
                <p className="mt-2 min-h-10 text-sm leading-5 text-muted">{club.description || "A campus community bringing people together around shared interests."}</p>
                {club.facultyCoordinator && <p className="mt-3 text-xs text-muted">Faculty coordinator · {club.facultyCoordinator}</p>}
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted"><Users size={14} />Come as you are</span>
                  <Link to={`/explore?clubId=${encodeURIComponent(club._id)}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:underline">See events <ArrowUpRight size={14} /></Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="mt-10 rounded-[1.6rem] bg-[#eef1e8] p-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8">
        <div><p className="font-display text-xl font-semibold">Want to see what’s happening next?</p><p className="mt-1 text-sm text-muted">Find a gathering that feels like your kind of thing.</p></div>
        <Link to="/explore" className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-ink/90 sm:mt-0">Browse events <ArrowUpRight size={16} /></Link>
      </div>
    </div>
  );
}
