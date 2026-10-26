import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import {
  createEvent,
  listEvents,
  getEvent,
  updateEvent,
  deleteEvent,
} from "../controllers/eventController.js";

const router = express.Router();
const eventManagers = [verifyToken, requireRole("club_admin", "super_admin")];

router.route("/").get(listEvents).post(...eventManagers, createEvent);
router.route("/:id").get(getEvent).put(...eventManagers, updateEvent).delete(...eventManagers, deleteEvent);

export default router;
