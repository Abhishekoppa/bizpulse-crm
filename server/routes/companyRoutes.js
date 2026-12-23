import { Router } from "express";
import {
  companyCreateSchema,
  companyUpdateSchema,
  createCompany,
  deleteCompany,
  getCompany,
  listCompanies,
  updateCompany,
} from "../controllers/companyController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listCompanies);
router.get("/:id", validateObjectId("id"), getCompany);
router.post("/", requireRole("Admin", "Manager"), validateBody(companyCreateSchema), createCompany);
router.put(
  "/:id",
  validateObjectId("id"),
  requireRole("Admin", "Manager"),
  validateBody(companyUpdateSchema),
  updateCompany
);
router.delete("/:id", validateObjectId("id"), requireRole("Admin"), deleteCompany);

export default router;
