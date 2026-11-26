import express from "express";
import { listAuditLogs } from "../controllers/auditController.js";
import { verifyToken, requireRole } from "../middleware/auth.js";

const router = express.Router();

router.get("/", verifyToken, requireRole("super_admin"), listAuditLogs);

export default router;
