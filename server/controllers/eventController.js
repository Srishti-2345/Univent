
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Club from "../models/Club.js";
import { enqueueEventUpdateNotifications } from "../services/notificationService.js";

const writableFields = ["title", "description", "date", "location", "capacity", "status"];
const validStatuses = ["upcoming", "ongoing", "completed", "cancelled"];

// Add the poster URL to the event response.
const addCoverUrl = (event) => {
  const data = event.toObject();

  data.cover = data.coverAsset?.objectKey
    ? `/api/events/${data._id}/cover`
    : null;

  return data;
};

const validateEventData = (data, { partial = false } = {}) => {
  const errors = [];
  const requiredFields = ["title", "description", "date", "location", "capacity"];

  if (!partial) {
    for (const field of requiredFields) {
      if (data[field] === undefined || data[field] === null || data[field] === "") {
        errors.push(`${field} is required`);
      }
    }
  }

  if (data.title !== undefined && (typeof data.title !== "string" || !data.title.trim() || data.title.trim().length > 160)) {
    errors.push("title must be a non-empty string of at most 160 characters");
  }
  if (data.description !== undefined && (typeof data.description !== "string" || !data.description.trim())) {
    errors.push("description must be a non-empty string");
  }
  if (data.location !== undefined && (typeof data.location !== "string" || !data.location.trim())) {
    errors.push("location must be a non-empty string");
  }
  if (data.date !== undefined && (Number.isNaN(Date.parse(data.date)) || typeof data.date !== "string")) {
    errors.push("date must be a valid date string");
  }
  if (data.capacity !== undefined && (!Number.isInteger(data.capacity) || data.capacity < 1)) {
    errors.push("capacity must be a positive integer");
  }
  if (data.status !== undefined && !validStatuses.includes(data.status)) {
    errors.push(`status must be one of: ${validStatuses.join(", ")}`);
  }
  return errors;
};

const createEvent = async (req, res) => {
  const errors = validateEventData(req.body);
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });

  try {
    const clubId = req.user.role === "super_admin" ? req.body.clubId : req.user.clubId;
    if (!clubId || !mongoose.isValidObjectId(clubId)) {
      return res.status(400).json({ success: false, message: "A valid club is required to create an event" });
    }
    const club = await Club.findOne({ _id: clubId, status: "active" });
    if (!club) return res.status(400).json({ success: false, message: "Club not found or not active" });
    const eventData = Object.fromEntries(writableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
    const event = await Event.create({ ...eventData, clubId: club._id, createdBy: req.user.id });
    return res.status(201).json({ success: true, data: event });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const listEvents = async (req, res) => {
  try {
    const filter = { visibility: "published" };
    if (req.query.upcoming === "true") filter.date = { $gte: new Date() };
    if (req.query.status) {
      if (!validStatuses.includes(req.query.status)) {
        return res.status(400).json({ success: false, message: `status must be one of: ${validStatuses.join(", ")}` });
      }
      filter.status = req.query.status;
    }
    const events = await Event.find(filter).sort({ date: 1 });
    return res.status(200).json({
      success: true,
      count: events.length,
      data: events.map(addCoverUrl),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const listManagedEvents = async (req, res) => {
  try {
    const filter = req.user.role === "super_admin" ? {} : { clubId: req.user.clubId };
    const events = await Event.find(filter).sort({ date: 1 });
    return res.status(200).json({ success: true, count: events.length, data: events });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (event.visibility !== "published") {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    return res.status(200).json({
      success: true,
      data: addCoverUrl(event),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  const updates = Object.fromEntries(writableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
  if (!Object.keys(updates).length) {
    return res.status(400).json({ success: false, message: "Provide at least one event field to update" });
  }
  const errors = validateEventData(updates, { partial: true });
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });

  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    const scope = req.user.role === "super_admin" ? {} : { clubId: req.user.clubId };
    const query = { _id: req.params.id, ...scope };
    if (updates.capacity !== undefined) {
      query.$expr = { $lte: ["$registrationCount", updates.capacity] };
    }
    const updatedEvent = await Event.findOneAndUpdate(query, { $set: updates }, {
      new: true,
      runValidators: true,
    });
    if (!updatedEvent) {
      if (updates.capacity !== undefined) {
        return res.status(409).json({ success: false, message: "Capacity cannot be lower than current active registrations" });
      }
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    const notificationFields = ["title", "description", "date", "location", "status"];
    const hasRelevantChange = notificationFields.some((field) => updates[field] !== undefined && String(event[field]) !== String(updatedEvent[field]));
    if (hasRelevantChange && updatedEvent.visibility === "published") {
      try {
        await enqueueEventUpdateNotifications(updatedEvent, {
          rescheduleReminders: updates.date !== undefined || updates.status !== undefined,
        });
      } catch (error) {
        console.error("Unable to queue event update notifications", error.message);
      }
    }
    return res.status(200).json({ success: true, message: "Event updated", data: updatedEvent });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const publishEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    if (event.status === "cancelled" || event.status === "completed") {
      return res.status(400).json({ success: false, message: "Cancelled or completed events cannot be published" });
    }
    event.visibility = "published";
    await event.save();
    return res.status(200).json({ success: true, message: "Event published", data: event });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const deleteEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    const scope = req.user.role === "super_admin" ? {} : { clubId: req.user.clubId };
    const deletedEvent = await Event.findOneAndDelete({ _id: req.params.id, registrationCount: 0, ...scope });
    if (!deletedEvent) {
      return res.status(409).json({ success: false, message: "Events with registrations cannot be deleted; cancel the event instead" });
    }
    return res.status(200).json({ success: true, message: "Event deleted", data: deletedEvent });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { createEvent, listEvents, listManagedEvents, getEvent, updateEvent, deleteEvent, publishEvent };
