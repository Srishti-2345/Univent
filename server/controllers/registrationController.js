import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { enqueueRegistrationConfirmation, cancelRegistrationReminders } from "../services/notificationService.js";

const makeToken = () => randomBytes(32).toString("base64url");
const eventIdIsValid = (id) => mongoose.isValidObjectId(id);

const registerForEvent = async (req, res) => {
  const { eventId } = req.params;
  if (!eventIdIsValid(eventId)) return res.status(400).json({ success: false, message: "Invalid event id" });

  try {
    const existing = await Registration.findOne({ eventId, userId: req.user.id });
    if (existing?.status === "active") {
      return res.status(409).json({ success: false, message: "You are already registered for this event" });
    }

    const reservedEvent = await Event.findOneAndUpdate(
      { _id: eventId, visibility: "published", status: "upcoming", $expr: { $lt: ["$registrationCount", "$capacity"] } },
      { $inc: { registrationCount: 1 } },
      { new: true }
    );
    if (!reservedEvent) {
      const event = await Event.findById(eventId);
      if (!event || event.visibility !== "published") return res.status(404).json({ success: false, message: "Published event not found" });
      if (event.status !== "upcoming") return res.status(409).json({ success: false, message: "This event is not open for registration" });
      return res.status(409).json({ success: false, message: "Event is full" });
    }

    const token = makeToken();
    let registration;
    try {
      if (existing) {
        const updated = await Registration.findOneAndUpdate(
          { _id: existing._id, status: "cancelled" },
          { $set: { status: "active", checkInToken: token, checkedInAt: null } },
          { new: true, runValidators: true }
        );
        if (!updated) {
          await Event.updateOne({ _id: eventId }, { $inc: { registrationCount: -1 } });
          return res.status(409).json({ success: false, message: "You are already registered for this event" });
        }
        registration = updated;
      } else {
        registration = await Registration.create({ eventId, userId: req.user.id, checkInToken: token });
      }
    } catch (error) {
      await Event.updateOne({ _id: eventId }, { $inc: { registrationCount: -1 } });
      if (error.code === 11000) return res.status(409).json({ success: false, message: "You are already registered for this event" });
      throw error;
    }

    await enqueueRegistrationConfirmation(registration);
    return res.status(201).json({
      success: true,
      message: "Registered successfully",
      data: { id: registration._id, eventId, status: registration.status, checkInToken: token },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const cancelRegistration = async (req, res) => {
  const { eventId } = req.params;
  if (!eventIdIsValid(eventId)) return res.status(400).json({ success: false, message: "Invalid event id" });
  try {
    const registration = await Registration.findOneAndUpdate(
      { eventId, userId: req.user.id, status: "active", checkedInAt: null },
      { $set: { status: "cancelled" } },
      { new: true }
    );
    if (!registration) {
      const existing = await Registration.findOne({ eventId, userId: req.user.id, status: "active" });
      if (existing?.checkedInAt) return res.status(409).json({ success: false, message: "A checked-in registration cannot be cancelled" });
      return res.status(404).json({ success: false, message: "Active registration not found" });
    }
    await cancelRegistrationReminders(registration._id);
    await Event.updateOne({ _id: eventId, registrationCount: { $gt: 0 } }, { $inc: { registrationCount: -1 } });
    return res.status(200).json({ success: true, message: "Registration cancelled", data: registration });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const listMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({ userId: req.user.id, status: "active" })
      .select("+checkInToken")
      .populate("eventId");
    const data = registrations.map((registration) => ({
      id: registration._id,
      status: registration.status,
      checkInToken: registration.checkInToken,
      checkedInAt: registration.checkedInAt,
      event: registration.eventId,
    }));
    return res.status(200).json({ success: true, count: data.length, data });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const checkIn = async (req, res) => {
  const { checkInToken } = req.body;
  if (typeof checkInToken !== "string" || !checkInToken) {
    return res.status(400).json({ success: false, message: "checkInToken is required" });
  }
  try {
    const registration = await Registration.findOne({ checkInToken }).select("+checkInToken").populate("eventId");
    if (!registration) return res.status(404).json({ success: false, message: "Invalid check-in token" });
    if (registration.status !== "active") return res.status(409).json({ success: false, message: "Registration is not active" });
    const event = registration.eventId;
    if (!event || event.visibility !== "published" || ["cancelled", "completed"].includes(event.status)) {
      return res.status(409).json({ success: false, message: "Event is not accepting check-ins" });
    }
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    if (registration.checkedInAt) {
      return res.status(200).json({ success: true, alreadyCheckedIn: true, message: "Attendee was already checked in", data: { registrationId: registration._id, checkedInAt: registration.checkedInAt } });
    }
    const checkedIn = await Registration.findOneAndUpdate(
      { _id: registration._id, status: "active", checkedInAt: null },
      { $set: { checkedInAt: new Date() } },
      { new: true }
    );
    const result = checkedIn || await Registration.findById(registration._id);
    return res.status(200).json({
      success: true,
      alreadyCheckedIn: !checkedIn,
      message: checkedIn ? "Check-in successful" : "Attendee was already checked in",
      data: { registrationId: result._id, checkedInAt: result.checkedInAt },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getEventAttendees = async (req, res) => {
  const { eventId } = req.params;
  if (!eventIdIsValid(eventId)) return res.status(400).json({ success: false, message: "Invalid event id" });
  try {
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    const registrations = await Registration.find({ eventId, status: "active" })
      .populate("userId", "name email rollNumber")
      .select("userId status checkedInAt createdAt");
    return res.status(200).json({ success: true, count: registrations.length, data: registrations });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getAttendance = async (req, res) => {
  const { eventId } = req.params;
  if (!eventIdIsValid(eventId)) return res.status(400).json({ success: false, message: "Invalid event id" });
  try {
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    const checkedInCount = await Registration.countDocuments({ eventId, status: "active", checkedInAt: { $ne: null } });
    return res.status(200).json({
      success: true,
      data: { eventId, registered: event.registrationCount, checkedIn: checkedInCount, capacity: event.capacity },
    });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { registerForEvent, cancelRegistration, listMyRegistrations, checkIn, getEventAttendees, getAttendance };
