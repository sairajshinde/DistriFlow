import type { Request, Response } from "express";
import { userService } from "../services/user.service";
import type { ListUsersQuery, UpdateUserStatusInput } from "../validators/user.validator";

export const userController = {
  async list(req: Request, res: Response): Promise<void> {
    const data = await userService.listUsers(req.query as unknown as ListUsersQuery);
    res.json({ success: true, data });
  },

  async listPending(_req: Request, res: Response): Promise<void> {
    const data = await userService.listPending();
    res.json({ success: true, data });
  },

  async updateStatus(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);
    const data = await userService.updateStatus(
      userId,
      req.body as UpdateUserStatusInput,
      req.user!.id
    );
    res.json({ success: true, data });
  },

  async approve(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);
    const data = await userService.updateStatus(userId, { status: "approved" }, req.user!.id);
    res.json({ success: true, data });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);
    await userService.deleteUser(userId, req.user!.id);
    res.json({ success: true, message: "User deleted" });
  },
};

