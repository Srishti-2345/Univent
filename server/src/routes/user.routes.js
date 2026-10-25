const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { verifyToken, requireRole } = require('../middleware/auth');
const controller = require('../controllers/user.controller');

const router = express.Router();
router.get('/profile', verifyToken, asyncHandler(controller.getProfile));
router.patch('/:id/role', verifyToken, requireRole('super_admin'), asyncHandler(controller.updateUserRole));
module.exports = router;
