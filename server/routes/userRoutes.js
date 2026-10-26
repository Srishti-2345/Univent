import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import {getProfile,updateUserRole } from "../controllers/userController.js";

const router = express.Router();

router.get("/profile", verifyToken, getProfile);
router.patch("/:id/role", verifyToken, requireRole("super_admin"), updateUserRole);

export default router;