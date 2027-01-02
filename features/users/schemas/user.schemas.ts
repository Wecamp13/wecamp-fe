import { z } from "zod";

// POST /api/users
export const createUserSchema = z.object({
  email: z.string().min(1, "email.required").email("email.invalid"),
  password: z
    .string()
    .min(8, "password.minLength")
    .max(72, "password.maxLength"),
  full_name: z
    .string()
    .min(1, "full_name.required")
    .max(100, "full_name.maxLength")
    .trim(),
  phone: z.string().min(1, "phone.required").max(20, "phone.maxLength"),
  avatar_url: z.string().url("avatar_url.invalid").optional(),
  role_ids: z
    .array(z.string().uuid("role_ids.invalid"))
    .min(1, "role_ids.required"),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

// PATCH /api/users/{id}
export const updateUserSchema = createUserSchema.partial();

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;

// PATCH /api/users/{id}/status
export const changeUserStatusSchema = z.object({
  is_active: z.boolean(),
});

export type ChangeUserStatusFormValues = z.infer<typeof changeUserStatusSchema>;
