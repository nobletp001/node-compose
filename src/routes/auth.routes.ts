import { Router } from "express";
import { register, login, me } from "../controllers/auth.controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected route
router.get("/me", auth, me);

export default router;
