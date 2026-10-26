const express = require("express");
const { verifyToken, requireRole } = require("../middleware/auth");
const {
  createEvent,
  listEvents,
  getEvent,
  updateEvent,
  deleteEvent,
} = require("../controllers/eventController");

const router = express.Router();
const eventManagers = [verifyToken, requireRole("club_admin", "super_admin")];

router.route("/").get(listEvents).post(...eventManagers, createEvent);
router.route("/:id").get(getEvent).put(...eventManagers, updateEvent).delete(...eventManagers, deleteEvent);

module.exports = router;
