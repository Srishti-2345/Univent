import mongoose from "mongoose";
import Event from "../models/Event.js";
import EventFeedback from "../models/EventFeedback.js";
import Registration from "../models/Registration.js";

const getEventForFeedback = async (eventId) => {
  if (!mongoose.isValidObjectId(eventId)) return { error: "Invalid event id", status: 400 };
  const event = await Event.findById(eventId).select("_id clubId visibility");
  if (!event || event.visibility !== "published") return { error: "Published event not found", status: 404 };
  return { event };
};

const submitFeedback = async (req, res) => {
  try {
    const eventResult = await getEventForFeedback(req.params.eventId);
    if (eventResult.error) {
      return res.status(eventResult.status).json({ success: false, message: eventResult.error });
    }

    const registration = await Registration.findOne({
      eventId: eventResult.event._id,
      userId: req.user.id,
      status: "active",
      checkedInAt: { $ne: null },
    }).select("_id");
    if (!registration) {
      return res.status(403).json({ success: false, message: "Only checked-in attendees can submit feedback" });
    }

    const { rating, comment = "" } = req.body;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "rating must be an integer from 1 to 5" });
    }
    if (typeof comment !== "string" || comment.trim().length > 1000) {
      return res.status(400).json({ success: false, message: "comment must be a string of at most 1000 characters" });
    }

    const feedback = await EventFeedback.create({
      eventId: eventResult.event._id,
      userId: req.user.id,
      rating,
      comment: comment.trim(),
    });
    return res.status(201).json({
      success: true,
      message: "Feedback submitted",
      data: { rating: feedback.rating, comment: feedback.comment, createdAt: feedback.createdAt },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "You have already submitted feedback for this event" });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ success: false, message: "Invalid feedback" });
    }
    console.error("Event feedback submission failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getMyFeedback = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  try {
    const eventResult = await getEventForFeedback(req.params.eventId);
    if (eventResult.error) {
      return res.status(eventResult.status).json({ success: false, message: eventResult.error });
    }
    const [registration, feedback] = await Promise.all([
      Registration.findOne({
        eventId: eventResult.event._id,
        userId: req.user.id,
        status: "active",
        checkedInAt: { $ne: null },
      }).select("_id"),
      EventFeedback.findOne({ eventId: eventResult.event._id, userId: req.user.id })
        .select("rating comment createdAt")
        .lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: { feedback, canSubmit: Boolean(registration && !feedback) },
    });
  } catch (error) {
    console.error("Personal event feedback lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const listEventFeedback = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }
  try {
    const event = await Event.findById(req.params.eventId).select("_id clubId");
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const [feedback, total, ratingSummary] = await Promise.all([
      EventFeedback.find({ eventId: event._id })
        .select("rating comment createdAt")
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      EventFeedback.countDocuments({ eventId: event._id }),
      EventFeedback.aggregate([
        { $match: { eventId: event._id } },
        { $group: { _id: null, averageRating: { $avg: "$rating" } } },
      ]),
    ]);
    const averageRating = ratingSummary.length ? Number(ratingSummary[0].averageRating.toFixed(2)) : null;
    return res.status(200).json({
      success: true,
      count: total,
      data: { averageRating, feedback },
    });
  } catch (error) {
    console.error("Event feedback lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { submitFeedback, getMyFeedback, listEventFeedback };
