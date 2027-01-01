import { Op, col, type Transaction, type WhereOptions } from "sequelize";
import { Inventory } from "../models/inventory.model";
import { DocumentRecord } from "../models/document.model";
import type {
  CreateInventoryInput,
  ListInventoryQuery,
  UpdateInventoryInput,
} from "../validators/inventory.validator";

export const inventoryRepository = {
  async findById(id: number, transaction?: Transaction): Promise<Inventory | null> {
    return Inventory.findByPk(id, {
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    });
  },

  async findByIds(ids: number[], transaction?: Transaction): Promise<Inventory[]> {
    return Inventory.findAll({
      where: { id: { [Op.in]: ids } },
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    });
  },

  async findBySku(sku: string): Promise<Inventory | null> {
    return Inventory.findOne({ where: { sku } });
  },

  async findPaginated(query: ListInventoryQuery): Promise<{ rows: Inventory[]; count: number }> {
    const where: WhereOptions<Inventory> = {};

    if (query.category) {
      where.category = query.category;
    }

    if (query.lowStock) {
      Object.assign(where, {
        quantity: { [Op.lte]: col("reorderLevel") },
      });
    }

    if (query.search) {
      const pattern = `%${query.search}%`;
      Object.assign(where, {
        [Op.or]: [
          { productName: { [Op.like]: pattern } },
          { sku: { [Op.like]: pattern } },
          { description: { [Op.like]: pattern } },
        ],
      });
    }

    return Inventory.findAndCountAll({
      where,
      include: [
        {
          model: DocumentRecord,
          as: "documents",
          attributes: ["id", "originalName", "fileType", "fileSize", "createdAt"],
        },
      ],
      distinct: true,
      order: [["updatedAt", "DESC"]],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
  },

  async getCategories(): Promise<string[]> {
    const rows = await Inventory.findAll({
      attributes: ["category"],
      group: ["category"],
      order: [["category", "ASC"]],
    });
    return rows.map((row) => row.category);
  },

  async create(data: CreateInventoryInput): Promise<Inventory> {
    return Inventory.create(data);
  },

  async update(item: Inventory, data: UpdateInventoryInput): Promise<Inventory> {
    return item.update(data);
  },

  async delete(id: number): Promise<number> {
    return Inventory.destroy({ where: { id } });
  },
};

