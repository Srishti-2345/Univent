import User from "../models/User.js";
import Club from "../models/Club.js";
import mongoose from "mongoose";

const ALLOWED_ROLES = ["student", "club_admin", "super_admin"];

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("clubId", "name");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        clubId: user.clubId?._id ?? null,
        clubName: user.clubId?.name ?? null,
        rollNumber: user.rollNumber,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, clubId } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be student, club_admin or super_admin",
      });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role",
      });
    }

    if (role === "club_admin") {
      if (!clubId || !mongoose.isValidObjectId(clubId)) {
        return res.status(400).json({
          success: false,
          message: "A valid clubId is required for club_admin",
        });
      }

      const targetClub = await Club.findById(clubId);
      if (!targetClub || targetClub.status !== "active") {
        return res.status(400).json({
          success: false,
          message: "Club not found or not active",
        });
      }
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.role = role;
    user.clubId = role === "club_admin" ? clubId : null;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Role updated",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        clubId: user.clubId,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
const setUserActive = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid user id" });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot disable your own account",
      });
    }

    const user = await User.findByIdAndUpdate(id, { isActive }, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: isActive ? "Account enabled" : "Account disabled",
      data: { id: user._id, email: user.email, isActive: user.isActive },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export { getProfile, updateUserRole , setUserActive};