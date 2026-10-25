const mongoose = require('mongoose');
const Event = require('../models/event.model');
const HttpError = require('../utils/http-error');

const allowedFields = ['title', 'description', 'location', 'startDate', 'endDate', 'capacity', 'registeredCount', 'status'];
function requireValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid event ID.');
}
function validateDates(data) {
  if (data.startDate && data.endDate && new Date(data.endDate) <= new Date(data.startDate)) {
    throw new HttpError(400, 'End date must be after the start date.');
  }
}
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.createEvent = async (req, res) => {
  const input = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)));
  validateDates(input);
  const event = await Event.create(input);
  res.status(201).json({ success: true, data: event });
};

exports.listEvents = async (req, res) => {
  const { status, q, all } = req.query;
  const filter = {};
  if (status) filter.status = status;
  else if (all !== 'true') {
    filter.status = 'upcoming';
    filter.startDate = { $gte: new Date() };
  }
  if (q) filter.$or = [
    { title: { $regex: escapeRegex(q.slice(0, 80)), $options: 'i' } },
    { location: { $regex: escapeRegex(q.slice(0, 80)), $options: 'i' } },
  ];
  const events = await Event.find(filter).sort({ startDate: 1 }).limit(100).lean();
  res.json({ success: true, count: events.length, data: events });
};

exports.getEvent = async (req, res) => {
  requireValidId(req.params.id);
  const event = await Event.findById(req.params.id);
  if (!event) throw new HttpError(404, 'Event not found.');
  res.json({ success: true, data: event });
};

exports.updateEvent = async (req, res) => {
  requireValidId(req.params.id);
  const input = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)));
  const existing = await Event.findById(req.params.id);
  if (!existing) throw new HttpError(404, 'Event not found.');
  validateDates({ startDate: input.startDate || existing.startDate, endDate: input.endDate || existing.endDate });
  const event = await Event.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
  res.json({ success: true, data: event });
};

exports.deleteEvent = async (req, res) => {
  requireValidId(req.params.id);
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) throw new HttpError(404, 'Event not found.');
  res.json({ success: true, message: 'Event deleted.' });
};
