import express from "express";
import { register, login } from "../controllers/authController.js";
import { validateRegister, validateLogin} from "../middleware/validators.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many registration attempts. Please try again later.",
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many login attempts. Please try again later.",
});

router.post("/register", registerLimiter, validateRegister, register);
router.post("/login", loginLimiter, validateLogin, login);
export default router;