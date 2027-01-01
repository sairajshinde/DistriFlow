import { z } from "zod";
import { paginationQuerySchema } from "./common.validator";

export const createInventorySchema = z.object({
  sku: z.string().trim().min(2).max(48).transform((v) => v.toUpperCase()),
  productName: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80).default("General"),
  description: z.string().trim().max(2000).optional().nullable(),
  quantity: z.coerce.number().int().min(0).default(0),
  reorderLevel: z.coerce.number().int().min(0).default(20),
  unitPrice: z.coerce.number().positive("Unit price must be greater than 0"),
  unit: z.string().trim().min(1).max(32).default("pcs"),
  isActive: z.boolean().default(true),
});

export const updateInventorySchema = createInventorySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" }
);

export const listInventoryQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  lowStock: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export type CreateInventoryInput = z.infer<typeof createInventorySchema>;
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>;
export type ListInventoryQuery = z.infer<typeof listInventoryQuerySchema>;

