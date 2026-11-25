import mongoose from "mongoose";
import Event from "../models/Event.js";
import Notification from "../models/Notification.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js";

const MAX_ATTEMPTS = 6;
const LEASE_MS = 60_000;
const POLL_MS = 2_000;
const REMINDER_LEAD_MS = 24 * 60 * 60_000;
let workerTimer;
let workerRunning = false;

const enqueue = async (notification) => {
  try {
    await Notification.updateOne(
      { dedupeKey: notification.dedupeKey },
      { $setOnInsert: notification },
      { upsert: true }
    );
  } catch (error) {
    console.error("Unable to queue notification", { type: notification.type, error: error.message });
  }
};

const scheduleRegistrationReminder = async (registration, event) => {
  const reminderAt = new Date(new Date(event.date).getTime() - REMINDER_LEAD_MS);
  const registrationVersion = new Date(registration.updatedAt || registration.createdAt).getTime();
  const dedupeKey = `event-reminder:${registration._id}:${registrationVersion}`;
  const eligible = event.visibility === "published"
    && !["cancelled", "completed"].includes(event.status)
    && reminderAt > new Date();

  if (!eligible) {
    await Notification.updateOne({ dedupeKey }, {
      $set: { status: "skipped", lastError: "Reminder is no longer eligible" },
      $unset: { leaseExpiresAt: 1 },
    });
    return;
  }

  await Notification.updateOne(
    { dedupeKey, status: { $nin: ["sent", "processing"] } },
    {
      $set: {
        type: "event_reminder",
        userId: registration.userId,
        eventId: registration.eventId,
        registrationId: registration._id,
        status: "pending",
        attempts: 0,
        nextAttemptAt: reminderAt,
        lastError: null,
      },
      $setOnInsert: { dedupeKey },
      $unset: { leaseExpiresAt: 1 },
    },
    { upsert: true }
  ).catch((error) => {
    if (error.code !== 11000) throw error;
  });
};

const enqueueRegistrationConfirmation = async (registration) => {
  const registrationVersion = new Date(registration.updatedAt || registration.createdAt).getTime();
  await enqueue({
    type: "registration_confirmation",
    dedupeKey: `registration-confirmation:${registration._id}:${registrationVersion}`,
    userId: registration.userId,
    eventId: registration.eventId,
    registrationId: registration._id,
  });
  try {
    const event = await Event.findById(registration.eventId);
    if (event) await scheduleRegistrationReminder(registration, event);
  } catch (error) {
    console.error("Unable to schedule event reminder", error.message);
  }
};

const enqueueEventUpdateNotifications = async (event, { rescheduleReminders = false } = {}) => {
  const cursor = Registration.find({ eventId: event._id, status: "active" }).select("_id userId").lean().cursor();
  for await (const registration of cursor) {
    await enqueue({
      type: "event_update",
      dedupeKey: `event-update:${event._id}:${event.updatedAt.toISOString()}:${registration._id}`,
      userId: registration.userId,
      eventId: event._id,
      registrationId: registration._id,
    });
    if (rescheduleReminders) await scheduleRegistrationReminder(registration, event);
  }
};

const cancelRegistrationReminders = (registrationId) => Notification.updateMany(
  { registrationId, type: "event_reminder", status: { $in: ["pending", "processing"] } },
  { $set: { status: "skipped", lastError: "Registration was cancelled" }, $unset: { leaseExpiresAt: 1 } }
);

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

const formatDate = (date) => new Intl.DateTimeFormat("en", {
  dateStyle: "full", timeStyle: "short", timeZone: process.env.EVENT_TIME_ZONE || "UTC",
}).format(date);

const buildEmail = (type, user, event) => {
  const title = escapeHtml(event.title);
  const date = escapeHtml(formatDate(event.date));
  const location = escapeHtml(event.location);
  const name = escapeHtml(user.name);
  const update = type === "event_update";
  const reminder = type === "event_reminder";
  const subject = reminder
    ? `Tomorrow: ${event.title}`
    : update
      ? `Event update: ${event.title}`
      : `Registration confirmed: ${event.title}`;
  const intro = reminder
    ? `This is a reminder about an event you registered for, happening in about 24 hours.`
    : update
      ? `There has been an update to an event you registered for.`
      : `Your place is confirmed. We look forward to seeing you.`;
  return {
    subject,
    text: `Hi ${user.name},\n\n${intro}\n\n${event.title}\n${formatDate(event.date)}\n${event.location}\n\nUnievent`,
    html: `<p>Hi ${name},</p><p>${intro}</p><h2>${title}</h2><p>${date}<br>${location}</p><p>Unievent</p>`,
  };
};

const sendWithResend = async ({ id, user, event, type }) => {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) throw new Error("Email delivery is not configured (RESEND_API_KEY and EMAIL_FROM are required)");
  const message = buildEmail(type, user, event);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": String(id),
    },
    body: JSON.stringify({ from: EMAIL_FROM, to: [user.email], ...message }),
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
  return payload.id || null;
};

const claimNext = async () => {
  const now = new Date();
  await Notification.updateMany(
    { status: "processing", attempts: { $gte: MAX_ATTEMPTS }, leaseExpiresAt: { $lte: now } },
    { $set: { status: "failed", lastError: "Worker lease expired after the final delivery attempt" }, $unset: { leaseExpiresAt: 1 } }
  );
  return Notification.findOneAndUpdate(
    {
      attempts: { $lt: MAX_ATTEMPTS },
      $or: [
        { status: "pending", nextAttemptAt: { $lte: now } },
        { status: "processing", leaseExpiresAt: { $lte: now } },
      ],
    },
    { $set: { status: "processing", leaseExpiresAt: new Date(now.getTime() + LEASE_MS) }, $inc: { attempts: 1 } },
    { sort: { createdAt: 1 }, new: true }
  );
};

const startNotificationWorker = () => {
  if (workerTimer || !mongoose.connection.readyState) return;
  workerTimer = setInterval(async () => {
    if (workerRunning || !mongoose.connection.readyState) return;
    workerRunning = true;
    try {
      for (let count = 0; count < 10; count += 1) {
        const notification = await claimNext();
        if (!notification) break;
        await processClaimed(notification);
      }
    } catch (error) {
      console.error("Notification worker error", error.message);
    } finally {
      workerRunning = false;
    }
  }, POLL_MS);
  workerTimer.unref();
};

const processClaimed = async (notification) => {
  try {
    const [user, event, registration] = await Promise.all([
      User.findById(notification.userId).select("name email isActive"),
      Event.findById(notification.eventId),
      notification.registrationId ? Registration.findById(notification.registrationId) : null,
    ]);
    if (!user || user.isActive === false || !event || event.visibility !== "published"
      || (registration && registration.status !== "active")
      || (["registration_confirmation", "event_reminder"].includes(notification.type) && event.status === "cancelled")
      || (notification.type === "event_reminder" && (
        event.status === "completed"
        || new Date(event.date).getTime() <= Date.now()
        || new Date(event.date).getTime() - Date.now() < REMINDER_LEAD_MS - 60_000
      ))) {
      await Notification.updateOne({ _id: notification._id }, { $set: { status: "skipped", lastError: "Recipient or event is no longer eligible" }, $unset: { leaseExpiresAt: 1 } });
      return;
    }
    const providerMessageId = await sendWithResend({ id: notification._id, user, event, type: notification.type });
    await Notification.updateOne({ _id: notification._id }, { $set: { status: "sent", sentAt: new Date(), providerMessageId, lastError: null }, $unset: { leaseExpiresAt: 1 } });
  } catch (error) {
    const terminal = notification.attempts >= MAX_ATTEMPTS;
    const backoffMs = Math.min(60 * 60_000, 30_000 * (2 ** Math.max(0, notification.attempts - 1)));
    await Notification.updateOne({ _id: notification._id }, {
      $set: { status: terminal ? "failed" : "pending", nextAttemptAt: new Date(Date.now() + backoffMs), lastError: String(error.message || "Delivery failed").slice(0, 500) },
      $unset: { leaseExpiresAt: 1 },
    });
    if (terminal) console.error("Notification permanently failed", { notificationId: notification._id, type: notification.type });
  }
};

const listEventNotifications = async (eventId, { status, limit = 50 } = {}) => {
  const filter = { eventId };
  if (["pending", "processing", "sent", "failed", "skipped"].includes(status)) filter.status = status;
  const [notifications, counts] = await Promise.all([
    Notification.find(filter).select("type status attempts lastError sentAt createdAt updatedAt").sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.aggregate([{ $match: { eventId: new mongoose.Types.ObjectId(eventId) } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  return { notifications, counts: Object.fromEntries(counts.map(({ _id, count }) => [_id, count])) };
};

export { enqueueRegistrationConfirmation, enqueueEventUpdateNotifications, cancelRegistrationReminders, listEventNotifications, startNotificationWorker };
