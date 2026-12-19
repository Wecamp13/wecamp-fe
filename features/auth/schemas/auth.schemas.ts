import { z } from "zod";

// POST /api/auth/login
export const AuthLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(3),
});

export type AuthLoginFormValues = z.infer<typeof AuthLoginSchema>;

// POST /api/auth/register
export const AuthRegisterSchema = z.object({
  email: z.string().min(1).email(),
  password: z.string().min(1),
  confirm_password: z.string().min(1),
  full_name: z.string().min(1),
  phone: z.string().min(1),
  role: z.literal("CUSTOMER"),
});

export type AuthRegisterFormValues = z.infer<typeof AuthRegisterSchema>;

// POST /api/auth/logout
export const logoutSchema = z.object({
  refresh_token: z.string().min(1),
});

export type LogoutFormValues = z.infer<typeof logoutSchema>;
