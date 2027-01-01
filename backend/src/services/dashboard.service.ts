import { cacheGet, cacheSet } from "../config/redis";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";
import { dashboardRepository } from "../repositories/dashboard.repository";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function fillLastSixMonths(
  rows: Array<{ year: number; month: number; revenue: number; orders: number }>
) {
  const map = new Map<string, { revenue: number; orders: number }>();
  for (const row of rows) {
    map.set(`${row.year}-${row.month}`, { revenue: row.revenue, orders: row.orders });
  }

  const series: Array<{ label: string; year: number; month: number; revenue: number; orders: number }> = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const hit = map.get(`${year}-${month}`);
    series.push({
      label: `${MONTH_LABELS[month - 1]} ${String(year).slice(-2)}`,
      year,
      month,
      revenue: Number((hit?.revenue ?? 0).toFixed(2)),
      orders: hit?.orders ?? 0,
    });
  }
  return series;
}

export const dashboardService = {
  async getStats(actor: AuthenticatedUser) {
    const scopedUserId = actor.role === "dealer" ? actor.id : undefined;
    const cacheKey = `dashboard:stats:${scopedUserId ?? actor.role}`;

    const cached = await cacheGet<Record<string, unknown>>(cacheKey);
    if (cached) {
      return cached;
    }

    const [
      inventoryCounts,
      lowStockProducts,
      pendingUsersCount,
      orderSummary,
      statusBreakdown,
      monthlySalesRaw,
      topSellingProducts,
    ] = await Promise.all([
      dashboardRepository.getInventoryCounts(),
      dashboardRepository.getLowStockProducts(5),
      actor.role === "admin" ? dashboardRepository.getPendingUsersCount() : Promise.resolve(0),
      dashboardRepository.getOrderSummary(scopedUserId),
      dashboardRepository.getOrderStatusBreakdown(scopedUserId),
      dashboardRepository.getMonthlySales(6, scopedUserId),
      dashboardRepository.getTopSellingProducts(5, scopedUserId),
    ]);

    const result = {
      kpis: {
        totalProducts: inventoryCounts.totalProducts,
        lowStockCount: inventoryCounts.lowStockCount,
        totalOrders: orderSummary.totalOrders,
        totalRevenue: Number(orderSummary.totalRevenue.toFixed(2)),
        activePartners: orderSummary.activePartners,
        pendingUsersCount,
      },
      lowStockProducts,
      orderStatusBreakdown: statusBreakdown,
      monthlySales: fillLastSixMonths(monthlySalesRaw),
      topSellingProducts,
    };

    await cacheSet(cacheKey, result, 45);
    return result;
  },
};

