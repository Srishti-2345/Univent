
import express from "express";
import {
  verifyToken,
  optionalAuth,
  requireRole,
} from "../middleware/auth.js";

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
  getMyQrPass,
  checkIn,
  lookupRegistrations,
  checkInByRegistration,
  getEventAttendees,
  getAttendance,
} from "../controllers/registrationController.js";

import {
  uploadEventCover,
  getEventCover,
} from "../controllers/eventAssetController.js";

import {
  uploadEventPoster,
  validateImageContent,
} from "../middleware/upload.js";

import { generateCertificate } from "../controllers/certificateController.js";
import { getEventNotifications, retryEventNotification } from "../controllers/notificationController.js";
import { submitFeedback, getMyFeedback, listEventFeedback } from "../controllers/feedbackController.js";
import { exportEventAttendees } from "../controllers/eventExportController.js";
import { assignOperator, getEventOperators, removeOperator } from "../controllers/operatorController.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

const checkInLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyGenerator: (req) => req.user?.id || req.ip || "unknown",
  message: "Too many check-in attempts. Please wait a moment and try again.",
});

const eventManagers = [
  verifyToken,
  requireRole("club_admin", "super_admin"),
];

// Upload or replace an event poster.
router.post(
  "/:eventId/cover",
  ...eventManagers,
  uploadEventPoster,
  validateImageContent,
  uploadEventCover
);

// Published posters are public.
// Draft posters require an authorized admin.
router.get("/:eventId/cover", optionalAuth, getEventCover);

router.route("/")
  .get(listEvents)
  .post(...eventManagers, createEvent);

router.get("/managed", ...eventManagers, listManagedEvents);

router.post("/registrations/check-in", verifyToken, checkInLimiter, checkIn);
router.post("/:eventId/check-in", verifyToken, checkInLimiter, checkIn);
router.get("/:eventId/registrations/lookup", verifyToken, lookupRegistrations);
router.post("/:eventId/registrations/:registrationId/check-in", verifyToken, checkInLimiter, checkInByRegistration);

router.get(
  "/registrations/mine",
  verifyToken,
  requireRole("student"),
  listMyRegistrations
);

router.get(
  "/:eventId/registrations/me/pass",
  verifyToken,
  requireRole("student"),
  getMyQrPass
);

router.post(
  "/:eventId/registrations",
  verifyToken,
  requireRole("student"),
  registerForEvent
);

router.delete(
  "/:eventId/registrations/me",
  verifyToken,
  requireRole("student"),
  cancelRegistration
);

router.get("/:eventId/attendees", verifyToken, getEventAttendees);
router.get("/:eventId/attendees/export", ...eventManagers, exportEventAttendees);

router.get("/:eventId/attendance", verifyToken, getAttendance);
router.get("/:eventId/operators", ...eventManagers, getEventOperators);
router.post("/:eventId/operators", ...eventManagers, assignOperator);
router.delete("/:eventId/operators/:userId", ...eventManagers, removeOperator);
router.get("/:eventId/feedback/mine", verifyToken, requireRole("student"), getMyFeedback);
router.get("/:eventId/feedback", ...eventManagers, listEventFeedback);
router.post("/:eventId/feedback", verifyToken, requireRole("student"), submitFeedback);
router.get("/:eventId/notifications", ...eventManagers, getEventNotifications);
router.post("/:eventId/notifications/:notificationId/retry", ...eventManagers, retryEventNotification);
router.patch("/:id/publish", ...eventManagers, publishEvent);

router.route("/:id")
  .get(getEvent)
  .put(...eventManagers, updateEvent)
  .delete(...eventManagers, deleteEvent);

router.get(
  "/:eventId/certificate",
  verifyToken,
  requireRole("student"),
  generateCertificate
);

export default router;
