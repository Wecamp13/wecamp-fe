import { z } from "zod";
import axiosClient from "@/api/axios-client";
import { getMyPets } from "@/features/pets/api/pet.api";
import {
  createdAppointment,
  type AppointmentRequest,
} from "../schemas/create-appointment.schema";

const option = z.object({
  id: z.uuid(),
  name: z.string(),
  is_active: z.boolean(),
});
const clinics = z.object({ data: z.object({ items: z.array(option) }) });
const services = z.object({
  data: z.object({
    items: z.array(option.extend({ clinic_id: z.uuid(), price: z.number() })),
    meta: z.object({ total_pages: z.int().nonnegative() }),
  }),
});

async function allPages<T>(
  load: (
    page: number,
  ) => Promise<{ items: T[]; meta: { total_pages: number } }>,
) {
  const result: T[] = [];
  for (let page = 1; ; page++) {
    const { items, meta } = await load(page);
    result.push(...items);
    if (page >= meta.total_pages || !items.length) return result;
  }
}

export function listPets(signal: AbortSignal) {
  return allPages((page) => getMyPets({ page, limit: 100 }, signal));
}

export async function listClinics(signal: AbortSignal) {
  const { data } = await axiosClient.get<unknown>("/api/clinics", {
    params: { page: 1, limit: -1 },
    signal,
  });
  return clinics.parse(data).data.items.filter((item) => item.is_active);
}

export async function listServices(clinicId: string, signal: AbortSignal) {
  const items = await allPages(async (page) => {
    const { data } = await axiosClient.get<unknown>(
      `/api/clinics/${clinicId}/services`,
      {
        params: { page, limit: 100 },
        signal,
      },
    );
    return services.parse(data).data;
  });
  return items.filter((item) => item.is_active && item.clinic_id === clinicId);
}

export async function requestAppointment(input: AppointmentRequest) {
  const { data } = await axiosClient.post<unknown>("/api/appointments", {
    ...input,
    symptoms: input.symptoms || undefined,
    notes: input.notes || undefined,
  });
  return createdAppointment.parse(data).data;
}
