import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180).transform((v) => v.toLowerCase()),
  password: z.string().min(6).max(128),
  role: z.enum(["dealer", "distributor"]).default("dealer"),
  companyName: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  region: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(180).transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

