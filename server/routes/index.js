import { Router } from "express";
import { getDbMode } from "../config/db.js";
import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import activityRoutes from "./activityRoutes.js";
import companyRoutes from "./companyRoutes.js";
import customerRoutes from "./customerRoutes.js";
import leadRoutes from "./leadRoutes.js";
import saleRoutes from "./saleRoutes.js";
import taskRoutes from "./taskRoutes.js";
import eventRoutes from "./eventRoutes.js";
import employeeRoutes from "./employeeRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import simulatorRoutes from "./simulatorRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "bizpulse-api",
    db: getDbMode(),
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/activities", activityRoutes);
router.use("/companies", companyRoutes);
router.use("/customers", customerRoutes);
router.use("/leads", leadRoutes);
router.use("/sales", saleRoutes);
router.use("/tasks", taskRoutes);
router.use("/events", eventRoutes);
router.use("/employees", employeeRoutes);
router.use("/notifications", notificationRoutes);
router.use("/simulator", simulatorRoutes);

export default router;
