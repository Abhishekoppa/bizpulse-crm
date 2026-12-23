import { Router } from "express";
import {
  createSale,
  deleteSale,
  getSale,
  listSales,
  saleCreateSchema,
  saleUpdateSchema,
  updateSale,
} from "../controllers/saleController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listSales);
router.get("/:id", validateObjectId("id"), getSale);
router.post("/", requireRole("Admin", "Manager"), validateBody(saleCreateSchema), createSale);
router.put(
  "/:id",
  validateObjectId("id"),
  requireRole("Admin", "Manager"),
  validateBody(saleUpdateSchema),
  updateSale
);
router.delete("/:id", validateObjectId("id"), requireRole("Admin"), deleteSale);

export default router;
