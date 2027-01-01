import { z } from "zod";
import { paginationQuerySchema } from "./common.validator";

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        inventoryId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
      })
    )
    .min(1, "Order must contain at least one item"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "approved", "shipped", "delivered", "cancelled"]),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const listOrdersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["pending", "approved", "shipped", "delivered", "cancelled"]).optional(),
  search: z.string().trim().max(60).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

