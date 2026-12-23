import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  eventCreateSchema,
  listEvents,
} from "../controllers/eventController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listEvents);
router.post("/", requireRole("Admin", "Manager"), validateBody(eventCreateSchema), createEvent);
router.delete("/:id", validateObjectId("id"), requireRole("Admin", "Manager"), deleteEvent);

export default router;
