import type { Request, Response } from "express";
import { orderService } from "../services/order.service";
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from "../validators/order.validator";

export const orderController = {
  async list(req: Request, res: Response): Promise<void> {
    const data = await orderService.list(req.query as unknown as ListOrdersQuery, req.user!);
    res.json({ success: true, data });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const data = await orderService.getById(Number(req.params.id), req.user!);
    res.json({ success: true, data });
  },

  async create(req: Request, res: Response): Promise<void> {
    const data = await orderService.create(req.body as CreateOrderInput, req.user!);
    res.status(201).json({ success: true, data });
  },

  async updateStatus(req: Request, res: Response): Promise<void> {
    const data = await orderService.updateStatus(
      Number(req.params.id),
      req.body as UpdateOrderStatusInput,
      req.user!
    );
    res.json({ success: true, data });
  },

  async cancel(req: Request, res: Response): Promise<void> {
    const data = await orderService.updateStatus(
      Number(req.params.id),
      { status: "cancelled" },
      req.user!
    );
    res.json({ success: true, data });
  },
};

