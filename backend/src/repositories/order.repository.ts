import { Op, type Transaction, type WhereOptions } from "sequelize";
import { Order, type OrderStatus } from "../models/order.model";
import { OrderItem } from "../models/order-item.model";
import { User } from "../models/user.model";
import type { ListOrdersQuery } from "../validators/order.validator";

export interface CreateOrderData {
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  totalAmount: number;
  notes?: string | null;
}

export interface CreateOrderItemData {
  orderId: number;
  inventoryId: number;
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

const orderIncludes = [
  {
    model: User,
    as: "customer",
    attributes: ["id", "name", "email", "role", "companyName", "region"],
  },
  {
    model: OrderItem,
    as: "items",
    attributes: ["id", "inventoryId", "sku", "productName", "quantity", "unitPrice", "lineTotal"],
  },
];

export const orderRepository = {
  async findById(id: number, transaction?: Transaction): Promise<Order | null> {
    return Order.findByPk(id, {
      include: orderIncludes,
      transaction,
    });
  },

  async findPaginated(
    query: ListOrdersQuery,
    scopedUserId?: number
  ): Promise<{ rows: Order[]; count: number }> {
    const where: WhereOptions<Order> = {};

    if (scopedUserId !== undefined) {
      where.userId = scopedUserId;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      const pattern = `%${query.search}%`;
      Object.assign(where, {
        [Op.or]: [{ orderNumber: { [Op.like]: pattern } }, { notes: { [Op.like]: pattern } }],
      });
    }

    return Order.findAndCountAll({
      where,
      include: orderIncludes,
      distinct: true,
      order: [["createdAt", "DESC"]],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
  },

  async create(data: CreateOrderData, transaction: Transaction): Promise<Order> {
    return Order.create(data, { transaction });
  },

  async createItems(items: CreateOrderItemData[], transaction: Transaction): Promise<OrderItem[]> {
    return OrderItem.bulkCreate(items, { transaction });
  },

  async updateStatus(
    order: Order,
    status: OrderStatus,
    extra: { notes?: string | null; shippedAt?: Date | null; deliveredAt?: Date | null },
    transaction?: Transaction
  ): Promise<Order> {
    return order.update(
      {
        status,
        ...(extra.notes !== undefined ? { notes: extra.notes } : {}),
        ...(extra.shippedAt !== undefined ? { shippedAt: extra.shippedAt } : {}),
        ...(extra.deliveredAt !== undefined ? { deliveredAt: extra.deliveredAt } : {}),
      },
      { transaction }
    );
  },
};

