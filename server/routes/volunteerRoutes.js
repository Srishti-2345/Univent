import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import {
  assignVolunteer,
  getEventVolunteers,
  updateVolunteer,
  removeVolunteer,
  getMyDuties,
} from "../controllers/volunteerController.js";

const router = express.Router();

//Student route
// would be interpreted as a volunteerId parameter.
router.get("/my-duties", verifyToken, requireRole("student"), getMyDuties);

//Event volunteer management (admin only)
router.post("/events/:eventId", verifyToken, requireRole("club_admin", "super_admin"), assignVolunteer);
router.get("/events/:eventId", verifyToken, requireRole("club_admin", "super_admin"), getEventVolunteers);

//Individual volunteer record management (admin only)
router.patch("/:volunteerId", verifyToken, requireRole("club_admin", "super_admin"), updateVolunteer);
router.delete("/:volunteerId", verifyToken, requireRole("club_admin", "super_admin"), removeVolunteer);

export default router;

