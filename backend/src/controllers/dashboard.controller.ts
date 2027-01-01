import type { Request, Response } from "express";
import { dashboardService } from "../services/dashboard.service";

export const dashboardController = {
  async getStats(req: Request, res: Response): Promise<void> {
    const data = await dashboardService.getStats(req.user!);
    res.json({ success: true, data });
  },
};

