import { getDashboardMetrics } from "../services/analyticsService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getMetrics = asyncHandler(async (_req, res) => {
  const metrics = await getDashboardMetrics();
  res.json(metrics);
});
