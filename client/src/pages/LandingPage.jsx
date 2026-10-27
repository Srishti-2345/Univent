import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Compass, Heart, MapPin, Sparkles, TicketCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../api/client.js";
import { formatEventDate } from "../components/EventCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const steps = [
  { number: "01", icon: Compass, title: "Find your thing", description: "Browse campus clubs and events by the things you already love—or the things you want to try." },
  { number: "02", icon: TicketCheck, title: "Save your spot", description: "One quick registration gets your event pass ready. No awkward forms, no missing the good stuff." },
  { number: "03", icon: Heart, title: "Show up as you", description: "Bring a friend or come solo. Check in at the door and leave with a story, a skill, or a new friend." },
];

const clubHighlights = [
  { name: "Arts & culture", note: "Make something. See something.", icon: "✳", color: "bg-[#f0e5d7]", image: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=700&q=80" },
  { name: "Technology", note: "Curiosity looks good on you.", icon: "⌘", color: "bg-[#e2e8df]", image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=700&q=80" },
  { name: "Music & more", note: "Find your people, find your sound.", icon: "♫", color: "bg-[#ece5d5]", image: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=700&q=80" },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [eventCount, setEventCount] = useState(0);

  useEffect(() => {
    eventsApi.list()
      .then((response) => {
        const upcoming = response.data || [];
        setEvents(upcoming.slice(0, 3));
        setEventCount(upcoming.length);
      })
      .catch(() => {
        setEvents([]);
      });
  }, []);

  return (
    <div className="min-h-screen overflow-hidden bg-[#fafaf7] text-ink">
      <header className="absolute inset-x-0 top-0 z-20 px-5 sm:px-8 lg:px-14">
        <div className="mx-auto flex h-[82px] max-w-[1440px] items-center justify-between border-b border-white/15">
          <Link to="/" className="flex items-center gap-3 text-white">
            <span className="grid size-10 place-items-center rounded-2xl bg-lime text-ink"><Sparkles size={20} /></span>
            <span className="font-display text-xl font-extrabold tracking-tight">univent</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-white/85 md:flex">
            <a href="#about" className="transition hover:text-lime">Why Univent</a>
            <a href="#how-it-works" className="transition hover:text-lime">How it works</a>
            <Link to="/clubs" className="transition hover:text-lime">Clubs</Link>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <Link to="/account" className="hidden text-sm font-semibold text-white/90 hover:text-lime sm:inline">
                My profile
              </Link>
            ) : (
              <Link to="/auth" className="hidden text-sm font-semibold text-white/90 hover:text-lime sm:inline">Sign in</Link>
            )}
            <Link to="/clubs" className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2.5 text-xs font-bold text-ink transition hover:bg-white sm:px-5 sm:text-sm">
              Explore clubs <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero relative flex min-h-[690px] items-end bg-ink px-5 pb-14 pt-32 text-white sm:min-h-[760px] sm:px-8 sm:pb-20 lg:min-h-[820px] lg:px-14 lg:pb-24">
          <div className="absolute inset-0 bg-gradient-to-r from-[#101a14]/85 via-[#17241d]/55 to-[#17241d]/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101a14]/60 via-transparent to-[#101a14]/15" />
          <div className="relative mx-auto grid w-full max-w-[1440px] items-end gap-12 lg:grid-cols-[1fr_260px]">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/90 backdrop-blur sm:text-xs">
                <span className="size-2 rounded-full bg-lime" /> YOUR CAMPUS, A LITTLE CLOSER
              </span>
              <h1 className="mt-7 font-display text-5xl font-semibold leading-[1.02] tracking-[-0.055em] sm:text-6xl md:text-7xl lg:text-[88px]">
                Good things<br />happen <span className="italic text-lime">here.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-white/78 sm:text-lg sm:leading-8">
                Your people, your interests, your kind of campus. Find clubs and events that turn an ordinary week into something you’ll remember.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/clubs" className="inline-flex items-center gap-3 rounded-full bg-lime px-6 py-4 text-sm font-bold text-ink transition hover:bg-white">
                  Explore clubs <ArrowRight size={17} />
                </Link>
                <Link to="/explore" className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20">
                  Find an event <CalendarDays size={16} />
                </Link>
              </div>
            </div>
            <a href="#about" className="hidden items-center gap-3 pb-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/75 lg:inline-flex">
              <span className="grid size-10 place-items-center rounded-full border border-white/30"><ArrowDown size={16} /></span>
              A campus that feels like yours
            </a>
          </div>
          <div className="absolute bottom-7 right-6 rounded-full border border-white/20 bg-black/15 px-4 py-2 text-[10px] font-semibold tracking-wide text-white/70 backdrop-blur sm:right-10 lg:right-14">
            MADE FOR THE MOMENTS BETWEEN CLASSES
          </div>
        </section>

        <section id="about" className="px-5 py-20 sm:px-8 sm:py-28 lg:px-14">
          <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[#788275]">More than a calendar</p>
              <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Campus is a place.<br /><span className="text-[#82966a]">Community is what you make of it.</span></h2>
            </div>
            <div className="flex flex-col justify-end">
              <p className="max-w-2xl text-base leading-8 text-muted">
                Univent brings your campus clubs and events into one welcoming place. Discover what’s happening, meet people who get you, and make it easier to say yes to something new.
              </p>
              <Link to="/clubs" className="mt-6 inline-flex w-fit items-center gap-2 border-b border-ink/25 pb-1 text-sm font-bold text-ink hover:border-ink">
                Find your community <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <div className="mx-auto mt-14 grid max-w-[1240px] gap-4 md:grid-cols-3">
            {clubHighlights.map((item, index) => (
              <Link key={item.name} to="/clubs" className="group relative min-h-[290px] overflow-hidden rounded-[1.6rem] bg-[#dfe8dc] sm:min-h-[340px]">
                <img src={item.image} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111b15]/80 via-[#111b15]/10 to-transparent" />
                <div className="absolute left-5 top-5 grid size-11 place-items-center rounded-full bg-white/90 font-display text-xl text-ink">{item.icon}</div>
                <div className="absolute inset-x-5 bottom-5 text-white sm:bottom-6 sm:left-6">
                  <p className="text-xs font-medium text-white/75">{item.note}</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <h3 className="font-display text-2xl font-semibold">{item.name}</h3>
                    <span className="grid size-10 place-items-center rounded-full bg-lime text-ink transition group-hover:rotate-45"><ArrowUpRight size={19} /></span>
                  </div>
                </div>
                <span className="absolute right-5 top-6 text-xs font-bold text-white/70">0{index + 1}</span>
              </Link>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="bg-[#eef1e8] px-5 py-20 sm:px-8 sm:py-24 lg:px-14">
          <div className="mx-auto max-w-[1240px]">
            <div className="mb-12 max-w-xl">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#788275]">Easy as showing up</p>
              <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Your next favorite thing is three steps away.</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {steps.map(({ number, icon: Icon, title, description }) => (
                <article key={number} className="rounded-[1.6rem] border border-[#dfe5da] bg-[#fafbf8] p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-lime/60 text-ink"><Icon size={22} strokeWidth={1.7} /></span>
                    <span className="font-display text-sm font-bold text-[#9aa294]">{number}</span>
                  </div>
                  <h3 className="mt-8 font-display text-2xl font-semibold">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
                </article>
              ))}
            </div>
            <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-[1.6rem] bg-ink p-6 text-white sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="font-display text-xl font-semibold">Your campus is already full of good things.</p>
                <p className="mt-1 text-sm text-white/65">Let’s make it easier to find them.</p>
              </div>
              <Link to="/clubs" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-bold text-ink hover:bg-white">Explore clubs <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>

        <section className="px-5 py-20 sm:px-8 sm:py-24 lg:px-14">
          <div className="mx-auto max-w-[1240px]">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#788275]">A little something coming up</p>
                <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Make a plan. Make a memory.</h2>
              </div>
              <Link to="/explore" className="inline-flex items-center gap-2 text-sm font-bold hover:underline">See all events <ArrowRight size={16} /></Link>
            </div>
            {events.length ? (
              <div className="grid gap-4 md:grid-cols-3">
                {events.map((event) => (
                  <Link key={event._id} to={`/events/${event._id}`} className="group overflow-hidden rounded-[1.5rem] border border-line bg-white">
                    <div className="relative h-52 overflow-hidden bg-[#e5ebdf]">
                      {event.cover && <img src={event.cover} alt="" className="size-full object-cover transition duration-500 group-hover:scale-105" onError={(imageError) => { imageError.currentTarget.style.display = "none"; }} />}
                      <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide">{formatEventDate(event.date)}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 p-5">
                      <div><h3 className="font-display text-lg font-semibold">{event.title}</h3><p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><MapPin size={13} />{event.location}</p></div>
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime/55 transition group-hover:rotate-45"><ArrowUpRight size={17} /></span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-line bg-white p-8 text-center">
                <p className="font-display text-xl font-semibold">The next campus moment is yours to make.</p>
                <p className="mt-2 text-sm text-muted">Explore a club and find out what they have planned.</p>
                <Link to="/clubs" className="mt-4 inline-flex items-center gap-2 text-sm font-bold underline">Explore clubs <ArrowRight size={15} /></Link>
              </div>
            )}
            {eventCount > 3 && <p className="mt-4 text-center text-xs text-muted">{eventCount} upcoming ways to get involved</p>}
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-14">
          <div className="landing-cta relative mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] bg-[#17241d] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            <div className="absolute -right-20 -top-32 size-80 rounded-full bg-lime/15 blur-3xl" />
            <div className="absolute -bottom-40 left-1/4 size-80 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-lime text-ink"><Sparkles size={22} /></span>
              <h2 className="mt-6 font-display text-4xl font-semibold tracking-tight sm:text-5xl">The best part of campus might be the part you haven’t found yet.</h2>
              <p className="mt-4 text-sm leading-6 text-white/70 sm:text-base">Take a look around. There’s room for you here.</p>
              <Link to="/clubs" className="mt-7 inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 text-sm font-bold text-ink transition hover:bg-white">Explore clubs <ArrowRight size={17} /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#17241d] px-5 pb-8 pt-10 text-white sm:px-8 lg:px-14">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid gap-10 border-b border-white/15 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_.7fr_.7fr]">
            <div>
              <Link to="/" className="inline-flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-lime text-ink"><Sparkles size={20} /></span>
                <span className="font-display text-xl font-extrabold">univent</span>
              </Link>
              <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">A little more campus, a little more you. Find your people and make this place feel like yours.</p>
            </div>
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-white/45">Discover</p>
              <div className="space-y-3 text-sm text-white/75">
                <Link to="/clubs" className="block hover:text-lime">Explore clubs</Link>
                <Link to="/explore" className="block hover:text-lime">Upcoming events</Link>
                <Link to="/auth?mode=register" className="block hover:text-lime">Join Univent</Link>
              </div>
            </div>
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-white/45">Your campus life</p>
              <div className="space-y-3 text-sm text-white/75">
                <a href="#about" className="block hover:text-lime">About Univent</a>
                <a href="#how-it-works" className="block hover:text-lime">How it works</a>
                <Link to="/auth" className="block hover:text-lime">Sign in</Link>
              </div>
            </div>
          </div>
          <div className="flex flex-col justify-between gap-3 pt-6 text-xs text-white/45 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Univent. Made for campus, together.</p>
            <p>Discover something. Meet someone. Make it yours.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
