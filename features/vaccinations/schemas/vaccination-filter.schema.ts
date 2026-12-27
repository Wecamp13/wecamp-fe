import { z } from "zod";
import { sortFields, sortOrders, sources } from "../constants/vaccination.constants";

const date = z.union([z.literal(""), z.iso.date()]);
const fields = {
  source: z.enum(["", ...sources]),
  from_date: date,
  to_date: date,
  sort_by: z.enum(sortFields),
  sort_order: z.enum(sortOrders),
};

export const filterSchema = z.object({
  ...fields,
  search: z.string().trim().max(100),
}).refine(({ from_date, to_date }) => !to_date || from_date <= to_date, {
  path: ["to_date"],
});

const id = z.uuid().optional().catch(undefined);
export const listStateSchema = z.object({
  page: z.coerce.number().int().positive().max(Math.floor(Number.MAX_SAFE_INTEGER / 100)).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(10),
  source: fields.source.catch(""),
  from_date: date.catch(""),
  to_date: date.catch(""),
  sort_by: fields.sort_by.catch("administered_at"),
  sort_order: fields.sort_order.catch("DESC"),
  searchKey: id,
  pet_id: id,
  clinic_id: id,
}).transform((state) => {
  if (state.to_date && state.from_date > state.to_date) {
    state.from_date = "";
    state.to_date = "";
  }
  return state;
});

export const defaults = listStateSchema.parse({});
