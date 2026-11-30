import mongoose from "mongoose";
import Event from "../models/Event.js";
import User from "../models/User.js";
import Volunteer from "../models/Volunteer.js";

// POST /api/volunteers/events/:eventId
// Club admin assigns a student as volunteer for their event.

const assignVolunteer = async (req, res) => {
  const { eventId } = req.params;
  const { userId, email, roleTitle, taskDescription } = req.body;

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
  if (!roleTitle || typeof roleTitle !== "string" || !roleTitle.trim()) {
    return res.status(400).json({ success: false, message: "roleTitle is required" });
  }

  try {
    // 1. Check the event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // 2. Club-ownership guard (same pattern as your registrationController)
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    // 3. Check the target user actually exists (by userId or email)
    const targetUser = userId
      ? await User.findById(userId)
      : await User.findOne({ email: normalizedEmail });
    if (!targetUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // 4. Create the volunteer record
    const volunteer = await Volunteer.create({
      eventId,
      userId: targetUser._id,
      roleTitle: roleTitle.trim(),
      taskDescription: taskDescription?.trim() || "",
      status: "assigned",
      assignedBy: req.user.id,
    });

    await volunteer.populate("userId", "name email rollNumber");
    await volunteer.populate("assignedBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Volunteer assigned successfully",
      data: volunteer,
    });
  } catch (error) {
    // Duplicate key = user already assigned to this event
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This user is already assigned as a volunteer for this event",
      });
    }
    console.error("Volunteer assignment failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//GET /api/volunteers/events/:eventId
// Lists all volunteers for a specific event, with user details populated.

const getEventVolunteers = async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ success: false, message: "Invalid event id" });
  }

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    // Club-ownership guard
    if (req.user.role !== "super_admin" && String(event.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const volunteers = await Volunteer.find({ eventId })
      .populate("userId", "name email rollNumber")
      .populate("assignedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: volunteers.length,
      data: volunteers,
    });
  } catch (error) {
    console.error("Volunteer listing failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /api/volunteers/:volunteerId
//   - Admin confirms a volunteer: status → "confirmed"
//   - After event, mark as completed: status → "completed"
//   - Volunteer can't make it: status → "cancelled"

const updateVolunteer = async (req, res) => {
  const { volunteerId } = req.params;
  if (!mongoose.isValidObjectId(volunteerId)) {
    return res.status(400).json({ success: false, message: "Invalid volunteer id" });
  }

  const { status, roleTitle, taskDescription } = req.body;
  const updates = {};
  if (status !== undefined) updates.status = status;
  if (roleTitle !== undefined) updates.roleTitle = roleTitle.trim();
  if (taskDescription !== undefined) updates.taskDescription = taskDescription.trim();

  if (!Object.keys(updates).length) {
    return res.status(400).json({ success: false, message: "Provide at least one field to update" });
  }

  try {
    const volunteer = await Volunteer.findById(volunteerId);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: "Volunteer record not found" });
    }

    // Check club ownership via the event
    const event = await Event.findById(volunteer.eventId);
    if (req.user.role !== "super_admin" && String(event?.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    const updated = await Volunteer.findByIdAndUpdate(volunteerId, { $set: updates }, {
      new: true,
      runValidators: true,
    }).populate("userId", "name email rollNumber");

    return res.status(200).json({
      success: true,
      message: "Volunteer updated",
      data: updated,
    });
  } catch (error) {
    console.error("Volunteer update failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/volunteers/:volunteerId
// Why separate from "cancelled" status? Cancelling keeps a record

const removeVolunteer = async (req, res) => {
  const { volunteerId } = req.params;
  if (!mongoose.isValidObjectId(volunteerId)) {
    return res.status(400).json({ success: false, message: "Invalid volunteer id" });
  }

  try {
    const volunteer = await Volunteer.findById(volunteerId);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: "Volunteer record not found" });
    }

    // Club ownership check
    const event = await Event.findById(volunteer.eventId);
    if (req.user.role !== "super_admin" && String(event?.clubId) !== req.user.clubId) {
      return res.status(403).json({ success: false, message: "You do not have access to this event" });
    }

    await Volunteer.findByIdAndDelete(volunteerId);

    return res.status(200).json({
      success: true,
      message: "Volunteer removed successfully",
    });
  } catch (error) {
    console.error("Volunteer removal failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//GET /api/volunteers/my-duties
// Student sees all events they've been assigned as volunteer for.

const getMyDuties = async (req, res) => {
  try {
    const duties = await Volunteer.find({ userId: req.user.id })
      .populate("eventId", "title date location status")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: duties.length,
      data: duties,
    });
  } catch (error) {
    console.error("My duties lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { assignVolunteer, getEventVolunteers, updateVolunteer, removeVolunteer, getMyDuties };

