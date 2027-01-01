import { z } from "zod";
import { paginationQuerySchema } from "./common.validator";

export const listUsersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  role: z.enum(["admin", "distributor", "dealer"]).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;

