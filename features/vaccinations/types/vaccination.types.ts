import type { z } from "zod";
import type { areas } from "../constants/vaccination.constants";
import type { filterSchema, listStateSchema } from "../schemas/vaccination-filter.schema";
import type { vaccinationListSchema } from "../schemas/vaccination-list.schema";
import type { vaccinationDetailsSchema } from "../schemas/vaccination-details.schema";

export type Area = keyof typeof areas;
export type VaccinationScope = (typeof areas)[Area]["scope"];
export type VaccinationDetails = z.infer<typeof vaccinationDetailsSchema>["data"];
export type Filters = z.infer<typeof filterSchema>;
export type ListState = z.infer<typeof listStateSchema>;
export type VaccinationList = z.infer<typeof vaccinationListSchema>["data"];
export type Vaccination = VaccinationList["items"][number];
export type ListParams = Pick<ListState, "page" | "limit" | "pet_id" | "clinic_id"> &
  Partial<Filters> & { scope: VaccinationScope };
