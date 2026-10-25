const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { verifyToken, requireRole } = require('../middleware/auth');
const controller = require('../controllers/event.controller');

const router = express.Router();
const adminsOnly = [verifyToken, requireRole('club_admin', 'super_admin')];
router.route('/').post(...adminsOnly, asyncHandler(controller.createEvent)).get(asyncHandler(controller.listEvents));
router.route('/:id').get(asyncHandler(controller.getEvent))
  .put(...adminsOnly, asyncHandler(controller.updateEvent))
  .delete(...adminsOnly, asyncHandler(controller.deleteEvent));
module.exports = router;
