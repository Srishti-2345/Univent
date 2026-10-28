const STORAGE_KEY = "univent-demo-store";

const initialStore = () => ({
  clubs: [
    { _id: "club-design", name: "Design Society", slug: "design-society", category: "Arts & culture", description: "A creative community for curious minds.", status: "active" },
    { _id: "club-tech", name: "Tech Collective", slug: "tech-collective", category: "Technology", description: "Building ideas into things that matter.", status: "active" },
    { _id: "club-music", name: "Campus Music Lab", slug: "campus-music-lab", category: "Music", description: "Good sound, good people, no experience needed.", status: "active" },
    { _id: "club-outdoors", name: "Outdoor Club", slug: "outdoor-club", category: "Wellness", description: "A little fresh air goes a long way.", status: "active" },
  ],
  events: [
    { _id: "event-night-market", title: "The After Hours Market", description: "An evening of local makers, student-run pop-ups, live music, and the kind of food you think about all week.", date: "2026-11-06T18:00:00.000Z", location: "The Quad", capacity: 240, registrationCount: 186, status: "upcoming", visibility: "published", clubId: "club-design", cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=85" },
    { _id: "event-build-weekend", title: "Build Something Weekend", description: "48 hours, a team of makers, and a blank canvas. Bring an idea or just bring yourself.", date: "2026-11-12T09:00:00.000Z", location: "Innovation Hall", capacity: 120, registrationCount: 83, status: "upcoming", visibility: "published", clubId: "club-tech", cover: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=85" },
    { _id: "event-sound-session", title: "A Softer Kind of Sunday", description: "An unplugged afternoon with student artists, warm light, and nowhere else you need to be.", date: "2026-11-15T16:30:00.000Z", location: "The Greenhouse", capacity: 90, registrationCount: 52, status: "upcoming", visibility: "published", clubId: "club-music", cover: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1400&q=85" },
    { _id: "event-trail-day", title: "Outside, Together", description: "A beginner-friendly trail walk with a picnic at the lookout. Transport and snacks are on us.", date: "2026-11-21T08:30:00.000Z", location: "North Trailhead", capacity: 36, registrationCount: 24, status: "upcoming", visibility: "published", clubId: "club-outdoors", cover: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1400&q=85" },
    { _id: "event-creative-lab", title: "Make Room: Creative Lab", description: "A low-pressure workshop for trying a new medium, meeting a collaborator, and getting your hands messy.", date: "2026-11-25T14:00:00.000Z", location: "Studio 04", capacity: 60, registrationCount: 19, status: "upcoming", visibility: "published", clubId: "club-design", cover: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1400&q=85" },
    { _id: "event-open-mic", title: "Open Mic, Open Mind", description: "Poetry, half-finished songs, and stories worth sharing. Sign-ups are first come, first served.", date: "2026-12-02T19:00:00.000Z", location: "Café Common", capacity: 75, registrationCount: 31, status: "upcoming", visibility: "published", clubId: "club-music", cover: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=85" },
  ],
  registrations: [],
  attendees: [
    { id: "attendee-demo-1", name: "Avery Morgan", email: "avery@campus.edu", rollNumber: "U2026104", checkedInAt: "2026-10-25T16:02:00.000Z" },
    { id: "attendee-demo-2", name: "Jordan Lee", email: "jordan@campus.edu", rollNumber: "U2026118", checkedInAt: null },
    { id: "attendee-demo-3", name: "Sam Rivera", email: "sam@campus.edu", rollNumber: "U2026132", checkedInAt: null },
  ],
});

const readStore = () => {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    const store = initialStore();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return store;
  }
  return JSON.parse(saved);
};

const saveStore = (store) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
export const getMockEventById = (eventId) => initialStore().events.find((event) => event._id === eventId) || null;
export const getMockEventByTitle = (title) => initialStore().events.find((event) => event.title === title) || null;
const ok = (data, extras = {}) => ({ success: true, data, ...extras });
const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};
const makeToken = () => `UNI-${crypto.randomUUID().replaceAll("-", "").toUpperCase()}`;
const getDemoUser = () => {
  const saved = window.localStorage.getItem("univent-demo-user");
  return saved ? JSON.parse(saved) : null;
};

export const setDemoSessionUser = (user) => {
  if (user) {
    const mockUser = {
      ...user,
      id: String(user.id || user._id),
      clubId: user.role === "club_admin" ? "club-design" : null,
    };
    window.localStorage.setItem("univent-demo-user", JSON.stringify(mockUser));
  }
  else window.localStorage.removeItem("univent-demo-user");
};

export async function mockRequest(path, { method = "GET", body } = {}) {
  const route = path.replace(/^\/api/, "").split("?")[0];
  const verb = method.toUpperCase();
  const store = readStore();

  if (route === "/clubs" && verb === "GET") return ok(store.clubs, { count: store.clubs.length });
  const clubRoute = route.match(/^\/clubs\/([^/]+)$/);
  if (clubRoute && verb === "GET") {
    const club = store.clubs.find((item) => item._id === clubRoute[1]);
    if (!club) fail(404, "Club not found");
    return ok(club);
  }

  if (route === "/events" && verb === "GET") {
    const events = store.events.filter((event) => event.visibility === "published" && event.status !== "cancelled");
    return ok(events, { count: events.length });
  }
  if (route === "/events/managed" && verb === "GET") {
    const user = getDemoUser();
    if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can view managed events");
    const events = store.events.filter((event) => user.role === "super_admin" || event.clubId === user.clubId);
    return ok(events, { count: events.length });
  }
  if (route === "/events/registrations/mine" && verb === "GET") {
    const user = getDemoUser();
    if (!user) fail(401, "Sign in to see your events");
    const registrations = store.registrations.filter((item) => item.userId === user.id && item.status === "active");
    return ok(registrations.map((item) => ({
      id: item.id,
      status: item.status,
      checkInToken: item.checkInToken,
      checkedInAt: item.checkedInAt,
      event: store.events.find((event) => event._id === item.eventId),
    })), { count: registrations.length });
  }

  const eventRoute = route.match(/^\/events\/([^/]+)(?:\/(.*))?$/);
  if (eventRoute) {
    const [, eventId, action = ""] = eventRoute;
    const event = store.events.find((item) => item._id === eventId);
    if (action === "" && verb === "GET") {
      if (!event || event.visibility !== "published") fail(404, "Event not found");
      return ok(event);
    }
    if (action === "registrations" && verb === "POST") {
      const user = getDemoUser();
      if (!user) fail(401, "Sign in to register for events");
      if (!event || event.visibility !== "published") fail(404, "Event not found");
      const existing = store.registrations.find((item) => item.userId === user.id && item.eventId === eventId && item.status === "active");
      if (existing) fail(409, "You are already registered for this event");
      if (event.registrationCount >= event.capacity) fail(409, "Event is full");
      const registration = { id: `registration-${crypto.randomUUID()}`, eventId, userId: user.id, status: "active", checkInToken: makeToken(), checkedInAt: null };
      store.registrations.push(registration);
      event.registrationCount += 1;
      saveStore(store);
      return ok({ id: registration.id, eventId, status: registration.status, checkInToken: registration.checkInToken }, { message: "Registered successfully" });
    }
    if (action === "registrations/me" && verb === "DELETE") {
      const user = getDemoUser();
      const registration = store.registrations.find((item) => item.userId === user?.id && item.eventId === eventId && item.status === "active");
      if (!registration) fail(404, "Active registration not found");
      if (registration.checkedInAt) fail(409, "A checked-in registration cannot be cancelled");
      registration.status = "cancelled";
      if (event) event.registrationCount = Math.max(0, event.registrationCount - 1);
      saveStore(store);
      return ok(registration, { message: "Registration cancelled" });
    }
    if (action === "publish" && verb === "PATCH") {
      const user = getDemoUser();
      if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can publish events");
      if (!event || (user.role !== "super_admin" && event.clubId !== user.clubId)) fail(403, "You do not have access to this event");
      event.visibility = "published";
      saveStore(store);
      return ok(event, { message: "Event published" });
    }
    if (action === "attendees" && verb === "GET") {
      const user = getDemoUser();
      if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can view attendees");
      const eventRegs = store.registrations.filter((item) => item.eventId === eventId && item.status === "active");
      const attendees = eventRegs.map((item) => {
        const demo = store.attendees[(store.registrations.indexOf(item)) % store.attendees.length];
        return { _id: item.id, status: item.status, checkedInAt: item.checkedInAt, userId: { name: demo?.name || "Demo attendee", email: demo?.email || "student@campus.edu", rollNumber: demo?.rollNumber || "U2026001" } };
      });
      return ok(attendees, { count: attendees.length });
    }
    if (action === "attendance" && verb === "GET") {
      const user = getDemoUser();
      if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can view attendance");
      const active = store.registrations.filter((item) => item.eventId === eventId && item.status === "active");
      return ok({ eventId, registered: event?.registrationCount || 0, checkedIn: active.filter((item) => item.checkedInAt).length, capacity: event?.capacity || 0 });
    }
    if (!action && verb === "PUT") {
      const user = getDemoUser();
      if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can update events");
      if (!event || (user.role !== "super_admin" && event.clubId !== user.clubId)) fail(403, "You do not have access to this event");
      Object.assign(event, body);
      saveStore(store);
      return ok(event, { message: "Event updated" });
    }
    if (!action && verb === "DELETE") {
      const user = getDemoUser();
      if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can delete events");
      if (!event || (user.role !== "super_admin" && event.clubId !== user.clubId)) fail(403, "You do not have access to this event");
      const activeRegistrations = store.registrations.filter((item) => item.eventId === eventId && item.status === "active");
      if (activeRegistrations.length) fail(409, "Events with registrations cannot be deleted; cancel the event instead");
      store.events = store.events.filter((item) => item._id !== eventId);
      saveStore(store);
      return ok(event);
    }
  }

  if (route === "/events/registrations/check-in" && verb === "POST") {
    const user = getDemoUser();
    if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can check in attendees");
    const registration = store.registrations.find((item) => item.checkInToken === body?.checkInToken);
    if (!registration) fail(404, "Invalid check-in token");
    const event = store.events.find((item) => item._id === registration.eventId);
    if (user.role !== "super_admin" && event?.clubId !== user.clubId) fail(403, "You do not have access to this event");
    if (registration.status !== "active") fail(409, "Registration is not active");
    if (registration.checkedInAt) return ok({ registrationId: registration.id, checkedInAt: registration.checkedInAt }, { alreadyCheckedIn: true, message: "Attendee was already checked in" });
    registration.checkedInAt = new Date().toISOString();
    saveStore(store);
    return ok({ registrationId: registration.id, checkedInAt: registration.checkedInAt }, { alreadyCheckedIn: false, message: "Check-in successful" });
  }

  if (route === "/events" && verb === "POST") {
    const user = getDemoUser();
    if (!user || !["club_admin", "super_admin"].includes(user.role)) fail(403, "Only event managers can create events");
    const event = {
      _id: `event-${crypto.randomUUID()}`,
      ...body,
      date: new Date(body.date).toISOString(),
      registrationCount: 0,
      status: "upcoming",
      visibility: "draft",
      clubId: user.clubId || store.clubs[0]._id,
    };
    store.events.unshift(event);
    saveStore(store);
    return ok(event, { message: "Event created" });
  }

  fail(404, `Demo API route not found: ${verb} ${route}`);
}
