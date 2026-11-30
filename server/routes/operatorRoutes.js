import express from "express";
import { verifyToken } from "../middleware/auth.js";
import { getMyOperatorEvents } from "../controllers/operatorController.js";

const router = express.Router();

router.get("/my-events", verifyToken, getMyOperatorEvents);

export default router;
