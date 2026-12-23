import { Router } from "express";
import {
  createCustomer,
  customerCreateSchema,
  customerUpdateSchema,
  deleteCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from "../controllers/customerController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listCustomers);
router.get("/:id", validateObjectId("id"), getCustomer);
router.post("/", requireRole("Admin", "Manager"), validateBody(customerCreateSchema), createCustomer);
router.put(
  "/:id",
  validateObjectId("id"),
  requireRole("Admin", "Manager"),
  validateBody(customerUpdateSchema),
  updateCustomer
);
router.delete("/:id", validateObjectId("id"), requireRole("Admin"), deleteCustomer);

export default router;
