import express from "express";
import { verifyToken, requireRole } from "../middleware/auth.js";
import {
  addFinanceEntry,
  getEventFinances,
  updateFinanceEntry,
  deleteFinanceEntry,
} from "../controllers/financeController.js";

const router = express.Router();


const adminOnly = [verifyToken, requireRole("club_admin", "super_admin")];

//Event-scoped finance management
router.post("/events/:eventId", ...adminOnly, addFinanceEntry);
router.get("/events/:eventId", ...adminOnly, getEventFinances);

//Individual entry management
router.patch("/:entryId", ...adminOnly, updateFinanceEntry);
router.delete("/:entryId", ...adminOnly, deleteFinanceEntry);

export default router;

