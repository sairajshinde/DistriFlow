import crypto from "crypto";
import { sequelize } from "../config/db";
import { cacheDeleteByPrefix } from "../config/redis";
import type { OrderStatus } from "../models/order.model";
import { OrderItem } from "../models/order-item.model";
import { inventoryRepository } from "../repositories/inventory.repository";
import { orderRepository } from "../repositories/order.repository";
import type { AuthenticatedUser } from "../middlewares/auth.middleware";
import { AppError } from "../utils/app-error";
import { buildPaginationMeta } from "../utils/pagination";
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from "../validators/order.validator";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["approved", "cancelled"],
  approved: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${datePart}-${suffix}`;
}

export const orderService = {
  async list(query: ListOrdersQuery, actor: AuthenticatedUser) {
    const scopedUserId = actor.role === "dealer" ? actor.id : undefined;
    const { rows, count } = await orderRepository.findPaginated(query, scopedUserId);
    return {
      items: rows,
      pagination: buildPaginationMeta(query.page, query.limit, count),
    };
  },

  async getById(id: number, actor: AuthenticatedUser) {
    const order = await orderRepository.findById(id);
    if (!order) {
      throw AppError.notFound("Order not found");
    }
    if (actor.role === "dealer" && order.userId !== actor.id) {
      throw AppError.forbidden("You can only view your own orders");
    }
    return order;
  },

  async create(input: CreateOrderInput, actor: AuthenticatedUser) {
    // Combine duplicate inventoryId lines
    const qtyByInventoryId = new Map<number, number>();
    for (const line of input.items) {
      qtyByInventoryId.set(
        line.inventoryId,
        (qtyByInventoryId.get(line.inventoryId) ?? 0) + line.quantity
      );
    }

    const inventoryIds = Array.from(qtyByInventoryId.keys());

    const createdOrderId = await sequelize.transaction(async (transaction) => {
      const products = await inventoryRepository.findByIds(inventoryIds, transaction);
      const productMap = new Map(products.map((p) => [p.id, p]));

      let totalAmount = 0;
      const itemDrafts: Array<{
        inventoryId: number;
        sku: string;
        productName: string;
        quantity: number;
        unitPrice: number;
        lineTotal: number;
      }> = [];

      for (const [inventoryId, requestedQty] of qtyByInventoryId.entries()) {
        const product = productMap.get(inventoryId);
        if (!product || !product.isActive) {
          throw AppError.badRequest(`Product ID ${inventoryId} is unavailable`);
        }
        if (product.quantity < requestedQty) {
          throw AppError.badRequest(
            `Insufficient stock for ${product.productName} (${product.sku}). Available: ${product.quantity}, requested: ${requestedQty}`
          );
        }

        const unitPrice = Number(product.unitPrice);
        const lineTotal = Number((unitPrice * requestedQty).toFixed(2));
        totalAmount += lineTotal;

        await product.update({ quantity: product.quantity - requestedQty }, { transaction });

        itemDrafts.push({
          inventoryId: product.id,
          sku: product.sku,
          productName: product.productName,
          quantity: requestedQty,
          unitPrice,
          lineTotal,
        });
      }

      const order = await orderRepository.create(
        {
          orderNumber: generateOrderNumber(),
          userId: actor.id,
          status: "pending",
          totalAmount: Number(totalAmount.toFixed(2)),
          notes: input.notes ?? null,
        },
        transaction
      );

      await orderRepository.createItems(
        itemDrafts.map((item) => ({ ...item, orderId: order.id })),
        transaction
      );

      return order.id;
    });

    await cacheDeleteByPrefix("dashboard:");
    return orderRepository.findById(createdOrderId);
  },

  async updateStatus(id: number, input: UpdateOrderStatusInput, actor: AuthenticatedUser) {
    if (actor.role === "dealer" && input.status !== "cancelled") {
      throw AppError.forbidden("Dealers can only cancel their own pending orders");
    }

    await sequelize.transaction(async (transaction) => {
      const order = await orderRepository.findById(id, transaction);
      if (!order) {
        throw AppError.notFound("Order not found");
      }

      if (actor.role === "dealer" && order.userId !== actor.id) {
        throw AppError.forbidden("You can only modify your own orders");
      }

      if (actor.role === "dealer" && order.status !== "pending") {
        throw AppError.badRequest("Only pending orders can be cancelled by dealers");
      }

      const allowed = ALLOWED_TRANSITIONS[order.status as OrderStatus];
      if (!allowed.includes(input.status)) {
        throw AppError.badRequest(
          `Cannot transition order from "${order.status}" to "${input.status}"`
        );
      }

      // Restore inventory stock when an order is cancelled
      if (input.status === "cancelled") {
        const items = await OrderItem.findAll({ where: { orderId: order.id }, transaction });
        for (const item of items) {
          const product = await inventoryRepository.findById(item.inventoryId, transaction);
          if (product) {
            await product.update({ quantity: product.quantity + item.quantity }, { transaction });
          }
        }
      }

      const now = new Date();
      await orderRepository.updateStatus(
        order,
        input.status,
        {
          notes: input.notes ?? order.notes,
          ...(input.status === "shipped" ? { shippedAt: now } : {}),
          ...(input.status === "delivered" ? { deliveredAt: now } : {}),
        },
        transaction
      );
    });

    await cacheDeleteByPrefix("dashboard:");
    return orderRepository.findById(id);
  },
};
