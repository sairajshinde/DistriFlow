import type { Request, Response } from "express";
import { inventoryService } from "../services/inventory.service";
import type {
  CreateInventoryInput,
  ListInventoryQuery,
  UpdateInventoryInput,
} from "../validators/inventory.validator";

export const inventoryController = {
  async list(req: Request, res: Response): Promise<void> {
    const data = await inventoryService.list(req.query as unknown as ListInventoryQuery);
    res.json({ success: true, data });
  },

  async categories(_req: Request, res: Response): Promise<void> {
    const data = await inventoryService.getCategories();
    res.json({ success: true, data });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const data = await inventoryService.getById(Number(req.params.id));
    res.json({ success: true, data });
  },

  async create(req: Request, res: Response): Promise<void> {
    const data = await inventoryService.create(req.body as CreateInventoryInput);
    res.status(201).json({ success: true, data });
  },

  async update(req: Request, res: Response): Promise<void> {
    const data = await inventoryService.update(
      Number(req.params.id),
      req.body as UpdateInventoryInput
    );
    res.json({ success: true, data });
  },

  async remove(req: Request, res: Response): Promise<void> {
    await inventoryService.remove(Number(req.params.id));
    res.json({ success: true, message: "Inventory item deleted" });
  },
};

