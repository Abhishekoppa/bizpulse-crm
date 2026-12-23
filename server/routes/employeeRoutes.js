import { Router } from "express";
import {
  createEmployee,
  deleteEmployee,
  employeeCreateSchema,
  employeeUpdateSchema,
  getEmployee,
  listEmployees,
  updateEmployee,
} from "../controllers/employeeController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listEmployees);
router.get("/:id", validateObjectId("id"), getEmployee);
router.post("/", requireRole("Admin", "Manager"), validateBody(employeeCreateSchema), createEmployee);
router.put("/:id", validateObjectId("id"), validateBody(employeeUpdateSchema), updateEmployee);
router.delete("/:id", validateObjectId("id"), requireRole("Admin"), deleteEmployee);

export default router;
