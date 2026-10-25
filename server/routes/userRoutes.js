const express = require("express");
const { verifyToken, requireRole } = require("../middleware/auth");
const { getProfile, updateUserRole } = require("../controllers/userController");

const router = express.Router();

router.get("/profile", verifyToken, getProfile);
router.patch("/:id/role", verifyToken, requireRole("super_admin"), updateUserRole);

module.exports = router;