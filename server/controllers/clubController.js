import mongoose from "mongoose";
import Club from "../models/Club.js";

const createSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const createClub = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Club name is required" });
    }

    const slug = createSlug(name);
    if (!slug) {
      return res.status(400).json({ success: false, message: "Club name is not valid" });
    }

    const existing = await Club.findOne({ $or: [{ name: name.trim() }, { slug }] });
    if (existing) {
      return res.status(409).json({ success: false, message: "Club already exists" });
    }

    const club = await Club.create({
      name: name.trim(),
      slug,
      description,
      status: "active",
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, message: "Club created", data: club });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Club already exists" });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getClubs = async (req, res) => {
  try {
    const clubs = await Club.find({ status: "active" }).sort({ name: 1 });
    res.status(200).json({ success: true, data: clubs });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getClubById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid club id" });
    }

    const club = await Club.findById(id);
    if (!club) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    const isSuperAdmin = req.user && req.user.role === "super_admin";
    if (club.status !== "active" && !isSuperAdmin) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    res.status(200).json({ success: true, data: club });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateClub = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid club id" });
    }

    const isSuperAdmin = req.user.role === "super_admin";
    const isOwnClubAdmin =
      req.user.role === "club_admin" && req.user.clubId && String(req.user.clubId) === id;

    if (!isSuperAdmin && !isOwnClubAdmin) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to edit this club",
      });
    }

    const club = await Club.findById(id);
    if (!club) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ success: false, message: "Club name must be a non-empty string" });
      }
      const slug = createSlug(name);
      if (!slug) return res.status(400).json({ success: false, message: "Club name is not valid" });
      club.name = name.trim();
      club.slug = slug;
    }
    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({ success: false, message: "Description must be a string" });
      }
      club.description = description.trim();
    }

    await club.save();
    res.status(200).json({ success: true, message: "Club updated", data: club });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Club name already in use" });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateClubStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid club id" });
    }

    if (!["pending", "active", "suspended"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be pending, active or suspended",
      });
    }

    const club = await Club.findByIdAndUpdate(id, { status }, { new: true });
    if (!club) {
      return res.status(404).json({ success: false, message: "Club not found" });
    }

    res.status(200).json({ success: true, message: "Club status updated", data: club });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export { createClub, getClubs, getClubById, updateClub, updateClubStatus };
