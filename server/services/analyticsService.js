import { Customer, Lead, Sale, Task } from "../models/index.js";
import { MONTH_LABELS } from "../utils/formatters.js";
import { emitEvent } from "../socket/index.js";

/**
 * Computes dashboard metrics entirely via MongoDB aggregation pipelines.
 */
export async function getDashboardMetrics() {
  const now = new Date();
  const monthsBack = 12;
  const startDate = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1, 0, 0, 0, 0);

  const [saleTotalsAgg, leadAgg, customerCount, taskAgg, monthlyAgg, regionAgg] = await Promise.all([
    Sale.aggregate([
      {
        $group: {
          _id: "$status",
          totalAmount: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]),
    Lead.aggregate([
      {
        $group: {
          _id: "$stage",
          count: { $sum: 1 },
          totalValue: { $sum: "$value" },
        },
      },
    ]),
    Customer.countDocuments(),
    Task.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      {
        $match: {
          status: "Won",
          closeDate: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$closeDate" },
            month: { $month: "$closeDate" },
          },
          revenue: { $sum: "$amount" },
          dealsCount: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1 },
      },
    ]),
    Sale.aggregate([
      {
        $match: { status: "Won" },
      },
      {
        $group: {
          _id: "$region",
          revenue: { $sum: "$amount" },
          dealsCount: { $sum: 1 },
        },
      },
      {
        $sort: { revenue: -1 },
      },
    ]),
  ]);

  let totalRevenue = 0;
  let dealsClosed = 0;
  let openPipeline = 0;
  let lostCount = 0;
  let totalSalesCount = 0;
  for (const row of saleTotalsAgg) {
    totalSalesCount += row.count;
    if (row._id === "Won") {
      totalRevenue = row.totalAmount;
      dealsClosed = row.count;
    } else if (row._id === "Open") {
      openPipeline = row.totalAmount;
    } else if (row._id === "Lost") {
      lostCount = row.count;
    }
  }

  let activeLeads = 0;
  let totalLeads = 0;
  for (const row of leadAgg) {
    totalLeads += row.count;
    if (row._id !== "Won" && row._id !== "Lost") {
      activeLeads += row.count;
    }
  }

  let pendingTasks = 0;
  let openTasksCount = 0;
  for (const row of taskAgg) {
    if (row._id === "Pending") {
      pendingTasks = row.count;
    }
    if (row._id !== "Completed") {
      openTasksCount += row.count;
    }
  }

  // Zero-fill trailing 12 months so charts remain continuous
  const monthlyMap = new Map();
  for (const row of monthlyAgg) {
    monthlyMap.set(`${row._id.year}-${row._id.month}`, {
      revenue: row.revenue,
      dealsCount: row.dealsCount,
    });
  }

  const monthlySales = [];
  for (let i = monthsBack - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const key = `${year}-${month}`;
    const entry = monthlyMap.get(key) || { revenue: 0, dealsCount: 0 };
    monthlySales.push({
      month,
      year,
      label: `${MONTH_LABELS[d.getMonth()]} ${String(year).slice(-2)}`,
      revenue: entry.revenue,
      dealsCount: entry.dealsCount,
    });
  }

  const closedDecisions = dealsClosed + lostCount;
  const winRate = closedDecisions > 0 ? Math.round((dealsClosed / closedDecisions) * 100) : 0;

  return {
    totalRevenue,
    activeLeads,
    totalLeads,
    totalCustomers: customerCount,
    dealsClosed,
    pendingTasks,
    openTasksCount,
    openPipeline,
    totalSalesCount,
    winRate,
    monthlySales,
    salesByRegion: regionAgg.map((r) => ({
      region: r._id || "West",
      revenue: r.revenue,
      dealsCount: r.dealsCount,
    })),
    updatedAt: now.toISOString(),
  };
}

export async function broadcastDashboardUpdate() {
  try {
    const metrics = await getDashboardMetrics();
    emitEvent("dashboard:updated", metrics);
    return metrics;
  } catch (err) {
    console.error("[Analytics] Failed to broadcast dashboard update:", err.message);
    return null;
  }
}
