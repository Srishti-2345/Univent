const express = require('express');
const asyncHandler = require('../utils/async-handler');
const controller = require('../controllers/event.controller');

const router = express.Router();
router.route('/').post(asyncHandler(controller.createEvent)).get(asyncHandler(controller.listEvents));
router.route('/:id').get(asyncHandler(controller.getEvent)).put(asyncHandler(controller.updateEvent)).delete(asyncHandler(controller.deleteEvent));
module.exports = router;
