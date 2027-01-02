import { z } from "zod";

// POST /api/clinics/:clinicId/admins
export const assignClinicAdminSchema = z.object({
  user_id: z.uuid(),
});

export type AssignClinicAdminFormValues = z.infer<
  typeof assignClinicAdminSchema
>;
