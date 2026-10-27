import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import { getProfile, updateUserRole, setUserActive } from "../controllers/userController.js";

const router = express.Router();

router.get("/profile", verifyToken, getProfile);
router.patch("/:id/role", verifyToken, requireRole("super_admin"), updateUserRole);
router.patch("/:id/active", verifyToken, requireRole("super_admin"), setUserActive);

export default router;
