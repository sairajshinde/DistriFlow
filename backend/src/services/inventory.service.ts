import { cacheDeleteByPrefix } from "../config/redis";
import { inventoryRepository } from "../repositories/inventory.repository";
import { AppError } from "../utils/app-error";
import { buildPaginationMeta } from "../utils/pagination";
import type {
  CreateInventoryInput,
  ListInventoryQuery,
  UpdateInventoryInput,
} from "../validators/inventory.validator";

export const inventoryService = {
  async list(query: ListInventoryQuery) {
    const { rows, count } = await inventoryRepository.findPaginated(query);
    return {
      items: rows,
      pagination: buildPaginationMeta(query.page, query.limit, count),
    };
  },

  async getById(id: number) {
    const item = await inventoryRepository.findById(id);
    if (!item) {
      throw AppError.notFound("Inventory item not found");
    }
    return item;
  },

  async getCategories() {
    return inventoryRepository.getCategories();
  },

  async create(input: CreateInventoryInput) {
    const existingSku = await inventoryRepository.findBySku(input.sku);
    if (existingSku) {
      throw AppError.conflict(`SKU "${input.sku}" already exists`);
    }
    const item = await inventoryRepository.create(input);
    await cacheDeleteByPrefix("dashboard:");
    return item;
  },

  async update(id: number, input: UpdateInventoryInput) {
    const item = await inventoryRepository.findById(id);
    if (!item) {
      throw AppError.notFound("Inventory item not found");
    }
    if (input.sku && input.sku !== item.sku) {
      const existingSku = await inventoryRepository.findBySku(input.sku);
      if (existingSku) {
        throw AppError.conflict(`SKU "${input.sku}" already exists`);
      }
    }
    const updated = await inventoryRepository.update(item, input);
    await cacheDeleteByPrefix("dashboard:");
    return updated;
  },

  async remove(id: number) {
    const item = await inventoryRepository.findById(id);
    if (!item) {
      throw AppError.notFound("Inventory item not found");
    }
    await inventoryRepository.delete(id);
    await cacheDeleteByPrefix("dashboard:");
  },
};

