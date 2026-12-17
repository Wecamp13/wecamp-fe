import { z } from "zod";

// POST /api/auth/login
export const AuthLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(3),
});

export type AuthLoginFormValues = z.infer<typeof AuthLoginSchema>;
