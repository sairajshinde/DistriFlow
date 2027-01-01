import { Op, col, fn, literal } from "sequelize";
import { Inventory } from "../models/inventory.model";
import { Order } from "../models/order.model";
import { OrderItem } from "../models/order-item.model";
import { User } from "../models/user.model";

export const dashboardRepository = {
  async getInventoryCounts(): Promise<{ totalProducts: number; lowStockCount: number }> {
    const [totalProducts, lowStockCount] = await Promise.all([
      Inventory.count({ where: { isActive: true } }),
      Inventory.count({
        where: {
          isActive: true,
          quantity: { [Op.lte]: col("reorderLevel") },
        },
      }),
    ]);
    return { totalProducts, lowStockCount };
  },

  async getLowStockProducts(limit = 5): Promise<Inventory[]> {
    return Inventory.findAll({
      where: {
        isActive: true,
        quantity: { [Op.lte]: col("reorderLevel") },
      },
      order: [["quantity", "ASC"]],
      limit,
    });
  },

  async getPendingUsersCount(): Promise<number> {
    return User.count({ where: { status: "pending" } });
  },

  async getOrderSummary(scopedUserId?: number): Promise<{
    totalOrders: number;
    totalRevenue: number;
    activePartners: number;
  }> {
    const where = scopedUserId !== undefined ? { userId: scopedUserId } : {};

    const [totalOrders, revenueRow, activePartners] = await Promise.all([
      Order.count({ where }),
      Order.findOne({
        attributes: [[fn("COALESCE", fn("SUM", col("totalAmount")), 0), "totalRevenue"]],
        where: {
          ...where,
          status: { [Op.ne]: "cancelled" },
        },
        raw: true,
      }) as Promise<{ totalRevenue?: string | number } | null>,
      scopedUserId === undefined
        ? User.count({
            where: {
              status: "approved",
              role: { [Op.in]: ["dealer", "distributor"] },
            },
          })
        : Promise.resolve(1),
    ]);

    return {
      totalOrders,
      totalRevenue: Number(revenueRow?.totalRevenue ?? 0),
      activePartners,
    };
  },

  async getOrderStatusBreakdown(
    scopedUserId?: number
  ): Promise<Array<{ status: string; count: number }>> {
    const rows = (await Order.findAll({
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      where: scopedUserId !== undefined ? { userId: scopedUserId } : {},
      group: ["status"],
      raw: true,
    })) as unknown as Array<{ status: string; count: string | number }>;

    return rows.map((row) => ({ status: row.status, count: Number(row.count) }));
  },

  async getMonthlySales(
    months = 6,
    scopedUserId?: number
  ): Promise<Array<{ month: number; year: number; revenue: number; orders: number }>> {
    const start = new Date();
    start.setMonth(start.getMonth() - (months - 1));
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    const rows = (await Order.findAll({
      attributes: [
        [fn("YEAR", col("createdAt")), "year"],
        [fn("MONTH", col("createdAt")), "month"],
        [fn("COALESCE", fn("SUM", col("totalAmount")), 0), "revenue"],
        [fn("COUNT", col("id")), "orders"],
      ],
      where: {
        ...(scopedUserId !== undefined ? { userId: scopedUserId } : {}),
        status: { [Op.ne]: "cancelled" },
        createdAt: { [Op.gte]: start },
      },
      group: [fn("YEAR", col("createdAt")), fn("MONTH", col("createdAt"))],
      order: [
        [fn("YEAR", col("createdAt")), "ASC"],
        [fn("MONTH", col("createdAt")), "ASC"],
      ],
      raw: true,
    })) as unknown as Array<{
      year: string | number;
      month: string | number;
      revenue: string | number;
      orders: string | number;
    }>;

    return rows.map((row) => ({
      year: Number(row.year),
      month: Number(row.month),
      revenue: Number(row.revenue),
      orders: Number(row.orders),
    }));
  },

  async getTopSellingProducts(
    limit = 5,
    scopedUserId?: number
  ): Promise<Array<{ inventoryId: number; sku: string; productName: string; quantitySold: number; revenue: number }>> {
    const rows = (await OrderItem.findAll({
      attributes: [
        "inventoryId",
        "sku",
        "productName",
        [fn("SUM", col("OrderItem.quantity")), "quantitySold"],
        [fn("SUM", col("OrderItem.lineTotal")), "revenue"],
      ],
      include: [
        {
          model: Order,
          as: "order",
          attributes: [],
          where: {
            ...(scopedUserId !== undefined ? { userId: scopedUserId } : {}),
            status: { [Op.ne]: "cancelled" },
          },
          required: true,
        },
      ],
      group: ["inventoryId", "sku", "productName"],
      order: [[literal("quantitySold"), "DESC"]],
      limit,
      raw: true,
    })) as unknown as Array<{
      inventoryId: string | number;
      sku: string;
      productName: string;
      quantitySold: string | number;
      revenue: string | number;
    }>;

    return rows.map((row) => ({
      inventoryId: Number(row.inventoryId),
      sku: row.sku,
      productName: row.productName,
      quantitySold: Number(row.quantitySold),
      revenue: Number(row.revenue),
    }));
  },
};

