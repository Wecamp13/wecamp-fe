import { z } from "zod";

// PATCH /api/profile
export const updateProfileSchema = z.object({
  full_name: z.string().min(1).optional(),
  phone: z.string().min(10).max(12).optional(),
  avatar_url: z.string().optional(),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;

// PATCH /api/profile/change-password
export const changePasswordSchema = z.object({
  old_password: z.string().min(1),
  new_password: z.string().min(1),
  confirm_password: z.string().min(1),
});

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
