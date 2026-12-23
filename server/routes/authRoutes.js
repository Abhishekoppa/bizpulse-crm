import { Router } from "express";
import { login, loginSchema, logout, me, register, registerSchema } from "../controllers/authController.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

router.post("/login", validateBody(loginSchema), login);
router.post("/register", optionalAuthenticate, validateBody(registerSchema), register);
router.get("/me", authenticate, me);
router.post("/logout", optionalAuthenticate, logout);

export default router;
