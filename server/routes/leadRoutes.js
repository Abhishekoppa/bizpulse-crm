import { Router } from "express";
import {
  convertLead,
  createLead,
  deleteLead,
  getLead,
  leadCreateSchema,
  leadUpdateSchema,
  listLeads,
  updateLead,
} from "../controllers/leadController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listLeads);
router.get("/:id", validateObjectId("id"), getLead);
router.post("/", requireRole("Admin", "Manager"), validateBody(leadCreateSchema), createLead);
router.put(
  "/:id",
  validateObjectId("id"),
  requireRole("Admin", "Manager"),
  validateBody(leadUpdateSchema),
  updateLead
);
router.post("/:id/convert", validateObjectId("id"), requireRole("Admin", "Manager"), convertLead);
router.delete("/:id", validateObjectId("id"), requireRole("Admin"), deleteLead);

export default router;
