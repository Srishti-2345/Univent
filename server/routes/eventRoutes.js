import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import {
  createEvent,
  listEvents,
  listManagedEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  publishEvent,
} from "../controllers/eventController.js";
import {
  registerForEvent,
  cancelRegistration,
  listMyRegistrations,
  checkIn,
  getEventAttendees,
  getAttendance,
} from "../controllers/registrationController.js";

import { generateCertificate } from "../controllers/certificateController.js";
import { getEventNotifications, retryEventNotification } from "../controllers/notificationController.js";

const router = express.Router();
const eventManagers = [verifyToken, requireRole("club_admin", "super_admin")];

router.route("/").get(listEvents).post(...eventManagers, createEvent);
router.get("/managed", ...eventManagers, listManagedEvents);
router.post("/registrations/check-in", ...eventManagers, checkIn);
router.get("/registrations/mine", verifyToken, requireRole("student"), listMyRegistrations);
router.post("/:eventId/registrations", verifyToken, requireRole("student"), registerForEvent);
router.delete("/:eventId/registrations/me", verifyToken, requireRole("student"), cancelRegistration);
router.get("/:eventId/attendees", ...eventManagers, getEventAttendees);
router.get("/:eventId/attendance", ...eventManagers, getAttendance);
router.get("/:eventId/notifications", ...eventManagers, getEventNotifications);
router.post("/:eventId/notifications/:notificationId/retry", ...eventManagers, retryEventNotification);
router.patch("/:id/publish", ...eventManagers, publishEvent);
router.route("/:id").get(getEvent).put(...eventManagers, updateEvent).delete(...eventManagers, deleteEvent);
router.get("/:eventId/certificate", verifyToken, requireRole("student"), generateCertificate);
export default router;
