const mongoose = require("mongoose");
const Event = require("../models/Event");

const writableFields = ["title", "description", "date", "location", "capacity", "status"];
const validStatuses = ["upcoming", "ongoing", "completed", "cancelled"];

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
    const eventData = Object.fromEntries(writableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
    const event = await Event.create({ ...eventData, createdBy: req.user.id });
    return res.status(201).json({ success: true, data: event });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const listEvents = async (req, res) => {
  try {
    const filter = {};
    if (req.query.upcoming === "true") filter.date = { $gte: new Date() };
    if (req.query.status) {
      if (!validStatuses.includes(req.query.status)) {
        return res.status(400).json({ success: false, message: `status must be one of: ${validStatuses.join(", ")}` });
      }
      filter.status = req.query.status;
    }
    const events = await Event.find(filter).sort({ date: 1 });
    return res.status(200).json({ success: true, count: events.length, data: events });
  } catch (error) {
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
    return res.status(200).json({ success: true, data: event });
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
    const event = await Event.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    return res.status(200).json({ success: true, message: "Event updated", data: event });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const deleteEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    return res.status(200).json({ success: true, message: "Event deleted", data: event });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { createEvent, listEvents, getEvent, updateEvent, deleteEvent };
