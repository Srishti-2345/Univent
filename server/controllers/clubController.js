import mongoose from "mongoose";
import Club from "../models/Club.js";
import Event from "../models/Event.js";
import { recordAuditEvent } from "../services/auditService.js";

const writableFields = ["description", "category", "facultyCoordinator", "contactEmail"];
const validStatuses = ["pending", "active", "suspended"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const validateClubData = (body, { partial = false } = {}) => {
  const errors = [];

  if (!partial && (typeof body.name !== "string" || !body.name.trim())) {
    errors.push("Club name is required");
  }
  if (body.name !== undefined && (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 160)) {
    errors.push("name must be a non-empty string of at most 160 characters");
  }

  for (const field of writableFields) {
    if (body[field] !== undefined && typeof body[field] !== "string") {
      errors.push(`${field} must be a string`);
    }
  }
  if (typeof body.contactEmail === "string" && body.contactEmail && !emailPattern.test(body.contactEmail.trim())) {
    errors.push("contactEmail must be a valid email address");
  }

  if (body.eventIds !== undefined) {
    if (!Array.isArray(body.eventIds) || body.eventIds.some((id) => !mongoose.isValidObjectId(id))) {
      errors.push("eventIds must be an array of valid event ids");
    } else if (new Set(body.eventIds.map(String)).size !== body.eventIds.length) {
      errors.push("eventIds cannot contain duplicates");
    }
  }

  return errors;
};

const validateEventsExist = async (eventIds, clubId) => {
  if (!eventIds?.length) return true;
  const filter = { _id: { $in: eventIds } };
  if (clubId) filter.clubId = clubId;
  const count = await Event.countDocuments(filter);
  return count === eventIds.length;
};

const createClub = async (req, res) => {
  const errors = validateClubData(req.body);
  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors });
  }

  const name = req.body.name.trim();
  const slug = createSlug(name);
  if (!slug) {
    return res.status(400).json({ success: false, message: "Club name is not valid" });
  }

  try {
    const eventIds = req.body.eventIds ?? [];
    if (!(await validateEventsExist(eventIds))) {
      return res.status(400).json({ success: false, message: "One or more eventIds do not exist" });
    }

    const existing = await Club.findOne({ $or: [{ name }, { slug }] }).select("_id");
    if (existing) {
      return res.status(409).json({ success: false, message: "Club already exists" });
    }

    const club = await Club.create({
      name,
      slug,
      description: req.body.description?.trim() ?? "",
      category: req.body.category?.trim() ?? "",
      facultyCoordinator: req.body.facultyCoordinator?.trim() ?? "",
      contactEmail: req.body.contactEmail?.trim().toLowerCase() ?? "",
      eventIds,
      status: "active",
      createdBy: req.user.id,
    });

    return res.status(201).json({ success: true, message: "Club created", data: club });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Club already exists" });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ success: false, message: "Invalid club details" });
    }
    console.error("Club creation failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getClubs = async (req, res) => {
  try {
    const clubs = await Club.find({ status: "active" }).sort({ name: 1 });
    return res.status(200).json({ success: true, count: clubs.length, data: clubs });
  } catch (error) {
    console.error("Club listing failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getClubById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid club id" });
  }

  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: "Club not found" });

    if (club.status !== "active" && req.user?.role !== "super_admin") {
      return res.status(404).json({ success: false, message: "Club not found" });
    }
    return res.status(200).json({ success: true, data: club });
  } catch (error) {
    console.error("Club lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const listClubEvents = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid club id" });
  }

  try {
    const club = await Club.findById(req.params.id).select("eventIds");
    if (!club) return res.status(404).json({ success: false, message: "Club not found" });

    const events = club.eventIds.length
      ? await Event.find({ _id: { $in: club.eventIds }, visibility: "published" }).sort({ date: 1 })
      : [];
    return res.status(200).json({ success: true, count: events.length, data: events });
  } catch (error) {
    console.error("Club events lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateClub = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid club id" });
  }

  const errors = validateClubData(req.body, { partial: true });
  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors });
  }

  if (!Object.keys(req.body).some((field) => field === "name" || writableFields.includes(field) || field === "eventIds")) {
    return res.status(400).json({ success: false, message: "Provide at least one club field to update" });
  }

  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: "Club not found" });

    const isSuperAdmin = req.user.role === "super_admin";
    const isOwnClubAdmin = req.user.role === "club_admin" && String(req.user.clubId) === String(club._id);
    if (!isSuperAdmin && !isOwnClubAdmin) {
      return res.status(403).json({ success: false, message: "You do not have permission to edit this club" });
    }

    if (req.body.name !== undefined) {
      const name = req.body.name.trim();
      const slug = createSlug(name);
      if (!slug) return res.status(400).json({ success: false, message: "Club name is not valid" });
      club.name = name;
      club.slug = slug;
    }

    for (const field of writableFields) {
      if (req.body[field] !== undefined) {
        club[field] = field === "contactEmail" ? req.body[field].trim().toLowerCase() : req.body[field].trim();
      }
    }

    if (req.body.eventIds !== undefined) {
      if (!(await validateEventsExist(req.body.eventIds, isSuperAdmin ? undefined : club._id))) {
        return res.status(400).json({ success: false, message: "One or more eventIds do not exist in this club" });
      }
      club.eventIds = req.body.eventIds;
    }

    await club.save();
    return res.status(200).json({ success: true, message: "Club updated", data: club });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Club name already in use" });
    }
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ success: false, message: "Invalid club details" });
    }
    console.error("Club update failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateClubStatus = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid club id" });
  }
  if (!validStatuses.includes(req.body.status)) {
    return res.status(400).json({ success: false, message: "Status must be pending, active or suspended" });
  }

  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ success: false, message: "Club not found" });
    const previousStatus = club.status;
    club.status = req.body.status;
    await club.save();
    if (previousStatus !== club.status) {
      const auditRecorded = await recordAuditEvent({
        actorId: req.user.id,
        action: "club.status_changed",
        targetType: "club",
        targetId: club._id,
        metadata: { previousStatus, status: club.status },
      });
      if (!auditRecorded) {
        return res.status(503).json({
          success: false,
          message: "The club status was saved, but its audit record could not be written. Contact an administrator.",
        });
      }
    }
    return res.status(200).json({ success: true, message: "Club status updated", data: club });
  } catch (error) {
    console.error("Club status update failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { createClub, getClubs, getClubById, listClubEvents, updateClub, updateClubStatus };
