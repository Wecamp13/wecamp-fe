import { z } from "zod";

// PATCH /api/roles/{id}
export const RoleUpdateSchema = z.object({
  description: z.string().min(1),
});

export type RoleUpdateFormValues = z.infer<typeof RoleUpdateSchema>;
