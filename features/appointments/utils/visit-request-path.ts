import { z } from "zod";

/** The service page where a visit is requested, optionally with a pet chosen. */
export function visitRequestPath(
  clinicId: string,
  serviceId: string,
  petId?: string,
) {
  const path = `/clinics/${clinicId}/services/${serviceId}`;
  return petId ? `${path}?pet=${petId}` : path;
}

/** Reads a return address. Anything but a service page gives `null`. */
export function parseVisitRequestPath(path: string | null) {
  const match = path?.match(/^\/clinics\/([^/?#]+)\/services\/([^/?#]+)$/);
  const ids = z.tuple([z.uuid(), z.uuid()]).safeParse(match?.slice(1));
  return ids.success ? { clinicId: ids.data[0], serviceId: ids.data[1] } : null;
}
