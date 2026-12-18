import { z } from "zod";

export const species = ["Dog", "Cat", "Rabbit", "Hamster", "Bird", "Fish", "Other"] as const;
export const genders = ["Male", "Female", "Unknown"] as const;
export const imageTypes = ["image/jpeg", "image/png", "image/webp"];

export function avatarError(file: File) {
  if (!imageTypes.includes(file.type) || !file.size) return "imageType";
  if (file.size > 10 * 1024 * 1024) return "imageSize";
}

export const petFormSchema = z.object({
  name: z.string().trim().min(1, "requiredName"),
  species: z.enum(species, { error: "requiredSpecies" }),
  species_other: z.string().trim(),
  gender: z.union([z.literal(""), z.enum(genders)]),
  breed: z.string().trim(),
  date_of_birth: z.string().refine(
    (date) => !date || (z.iso.date().safeParse(date).success &&
      date >= "0001-01-01" && date <= new Date().toISOString().slice(0, 10)), "invalidDate",
  ),
  weight: z.string().trim().refine((value) => {
    if (!value) return true;
    const number = Number(value.replace(",", "."));
    return /^\d+([.,]\d+)?$/.test(value) && Number.isFinite(number) && number > 0;
  }, "invalidWeight"),
  color: z.string().trim(),
  notes: z.string().trim(),
}).refine((values) => values.species !== "Other" || !!values.species_other, {
  path: ["species_other"], message: "requiredOther",
});

export const createPetSchema = petFormSchema.transform(({ name, species, species_other, gender, breed, date_of_birth, weight, color, notes }) => ({
  name,
  species,
  ...(species === "Other" && { species_other }),
  ...(gender && { gender }),
  ...(breed && { breed }),
  ...(date_of_birth && { date_of_birth }),
  ...(weight && { weight: Number(weight.replace(",", ".")) }),
  ...(color && { color }),
  ...(notes && { notes }),
}));

export type PetFormValues = z.input<typeof createPetSchema>;
export type CreatePetPayload = z.output<typeof createPetSchema> & { avatar_file_id?: string };
