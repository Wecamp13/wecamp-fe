import { z } from "zod";

// POST /api/users
export const createUserSchema = z.object({
  email: z.string().min(1).email(),
  password: z.string().min(8).max(72),
  full_name: z.string().min(1).max(100).trim(),
  phone: z.string().min(1).max(20),
  avatar_url: z.string().url().optional(),
  role_ids: z.array(z.string().uuid()).min(1),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;
