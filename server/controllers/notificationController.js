import mongoose from "mongoose";
import Event from "../models/Event.js";
import Notification from "../models/Notification.js";
import { listEventNotifications } from "../services/notificationService.js";

const getEventNotifications = async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) return res.status(400).json({ success: false, message: "Invalid event id" });
  try {
    const event = await Event.findById(eventId).select("clubId");
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(requestedLimit) ? Math.min(100, Math.max(1, requestedLimit)) : 50;
    const result = await listEventNotifications(eventId, { status: req.query.status, limit });
    return res.status(200).json({ success: true, data: result });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const retryEventNotification = async (req, res) => {
  const { eventId, notificationId } = req.params;
  if (![eventId, notificationId].every(mongoose.isValidObjectId)) {
    return res.status(400).json({ success: false, message: "Invalid event or notification id" });
  }
  try {
    const event = await Event.findById(eventId).select("clubId");
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, eventId, status: "failed" },
      { $set: { status: "pending", attempts: 0, nextAttemptAt: new Date(), lastError: null } },
      { new: true }
    ).select("_id status attempts nextAttemptAt");
    if (!notification) return res.status(404).json({ success: false, message: "Failed notification not found" });
    return res.status(200).json({ success: true, message: "Notification queued for retry", data: notification });
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { getEventNotifications, retryEventNotification };
