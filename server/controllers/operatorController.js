import mongoose from "mongoose";
import Event from "../models/Event.js";
import EventOperator from "../models/EventOperator.js";
import User from "../models/User.js";
import { recordAuditEvent } from "../services/auditService.js";

const assignOperator = async (req, res) => {
  const { eventId } = req.params;
  const { userId, email } = req.body;

  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }

  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!userId && !normalizedEmail) {
    return res.status(400).json({ success: false, message: "A valid userId or email is required" });
  }
  if (userId && !mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ success: false, message: "Invalid userId" });
  }

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const targetUser = userId
      ? await User.findById(userId)
      : await User.findOne({ email: normalizedEmail });

    if (!targetUser || targetUser.isActive === false) {
      return res.status(404).json({ success: false, message: "Active user not found" });
    }

    const operator = await EventOperator.create({
      eventId,
      userId: targetUser._id,
      assignedBy: req.user.id,
    });

    await operator.populate("userId", "name email rollNumber role");
    await operator.populate("assignedBy", "name email");

    await recordAuditEvent({
      actorId: req.user.id,
      action: "operator.assigned",
      targetType: "event",
      targetId: event._id,
      metadata: { operatorUserId: String(targetUser._id) },
    });

    return res.status(201).json({
      success: true,
      message: "Check-in operator assigned",
      data: operator,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This user is already assigned as a check-in operator for this event",
      });
    }
    console.error("Operator assignment failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getEventOperators = async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const operators = await EventOperator.find({ eventId })
      .populate("userId", "name email rollNumber role")
      .populate("assignedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: operators.length,
      data: operators,
    });
  } catch (error) {
    console.error("Operator listing failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const removeOperator = async (req, res) => {
  const { eventId, userId } = req.params;
  if (!mongoose.isValidObjectId(eventId) || !mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ success: false, message: "Invalid event or user id" });
  }

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const deleted = await EventOperator.findOneAndDelete({ eventId, userId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Operator assignment not found" });
    }

    await recordAuditEvent({
      actorId: req.user.id,
      action: "operator.removed",
      targetType: "event",
      targetId: event._id,
      metadata: { operatorUserId: String(userId) },
    });

    return res.status(200).json({
      success: true,
      message: "Check-in operator removed",
    });
  } catch (error) {
    console.error("Operator removal failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getMyOperatorEvents = async (req, res) => {
  try {
    const assignments = await EventOperator.find({ userId: req.user.id })
      .select("eventId")
      .lean();
    const eventIds = assignments.map((item) => item.eventId);

    const events = eventIds.length
      ? await Event.find({ _id: { $in: eventIds } }).sort({ date: 1 })
      : [];

    return res.status(200).json({
      success: true,
      count: events.length,
      data: events,
    });
  } catch (error) {
    console.error("Operator event lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { assignOperator, getEventOperators, removeOperator, getMyOperatorEvents };
