export const areas = {
  admin: { role: "ADMIN", scope: "all" },
  "clinic-admin": { role: "CLINIC_ADMIN", scope: "clinic" },
  customer: { role: "CUSTOMER", scope: "mine" },
} as const;

export const sources = ["SELF_REPORTED", "CLINIC_RECORDED", "ADMIN_RECORDED"] as const;
export const sortFields = ["administered_at", "next_due_at", "vaccine_name", "created_at"] as const;
export const sortOrders = ["DESC", "ASC"] as const;
