import { z } from "zod";

export const uploadDocumentBodySchema = z.object({
  productId: z.coerce.number().int().positive("Valid productId is required"),
});

export type UploadDocumentBody = z.infer<typeof uploadDocumentBodySchema>;

