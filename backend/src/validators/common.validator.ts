import { z } from "zod";

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid numeric ID"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

