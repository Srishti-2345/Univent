import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import {
  createClub,
  getClubs,
  getClubById,
  updateClub,
  updateClubStatus,
} from "../controllers/clubController.js";

const router = express.Router();

router.get("/", getClubs);
router.get("/:id", getClubById);
router.post("/", verifyToken, requireRole("super_admin"), createClub);
router.patch("/:id", verifyToken, requireRole("super_admin", "club_admin"), updateClub);
router.patch("/:id/status", verifyToken, requireRole("super_admin"), updateClubStatus);

export default router;