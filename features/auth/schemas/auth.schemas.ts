import { z } from "zod";

// POST /api/auth/login
export const AuthLoginSchema = z.object({
  email: z.string().email("email.invalid"),
  password: z.string().min(3, "password.minLength"),
});

export type AuthLoginFormValues = z.infer<typeof AuthLoginSchema>;

// POST /api/auth/register
export const AuthRegisterSchema = z
  .object({
    email: z.string().min(1, "email.required").email("email.invalid"),
    password: z
      .string()
      .min(8, { error: "password.minLength" })
      .regex(/[A-Z]/, { error: "password.uppercase" })
      .regex(/[a-z]/, { error: "password.lowercase" })
      .regex(/[0-9]/, { error: "password.number" }),
    confirm_password: z.string().min(8, "confirm_password.minLength"),
    full_name: z.string().min(1, "full_name.required"),
    phone: z
      .string()
      .min(10, "phone.minLength")
      .max(20, "phone.maxLength"),
    role: z.literal("CUSTOMER"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "password.confirmMismatch",
    path: ["confirm_password"],
  });

export type AuthRegisterFormValues = z.infer<typeof AuthRegisterSchema>;

// POST /api/auth/logout
export const logoutSchema = z.object({
  refresh_token: z.string().min(1),
});

export type LogoutFormValues = z.infer<typeof logoutSchema>;
