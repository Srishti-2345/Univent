import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { recordAuditEvent } from "../services/auditService.js";

const escapeCsvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const exportEventAttendees = async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }

  try {
    const event = await Event.findById(eventId).select("_id clubId");
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const attendees = await Registration.find({ eventId, status: "active" })
      .populate("userId", "name")
      .select("userId checkedInAt createdAt")
      .sort({ createdAt: 1 })
      .lean();
    const rows = [
      ["Name", "Check-in status", "Checked in at", "Registered at"],
      ...attendees.map((attendee) => [
        attendee.userId?.name || "Attendee",
        attendee.checkedInAt ? "Checked in" : "Registered",
        attendee.checkedInAt ? new Date(attendee.checkedInAt).toISOString() : "",
        attendee.createdAt ? new Date(attendee.createdAt).toISOString() : "",
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}`;
    const auditRecorded = await recordAuditEvent({
      actorId: req.user.id,
      action: "event.attendees_exported",
      targetType: "event",
      targetId: event._id,
      metadata: { recordCount: attendees.length },
    });
    if (!auditRecorded) {
      return res.status(503).json({
        success: false,
        message: "Export was not completed because the audit log could not be written. Try again later.",
      });
    }

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="event-attendees-${event._id}.csv"`);
    return res.status(200).send(csv);
  } catch (error) {
    console.error("Event attendee export failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { exportEventAttendees };
