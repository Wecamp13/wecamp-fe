import { differenceInMonths, differenceInYears, isValid, parseISO } from "date-fns";

export function petAge(birthDate: string | null, today: Date) {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const birth = parseISO(birthDate);
  if (!isValid(birth) || birth > today) return null;

  const years = differenceInYears(today, birth);
  if (years > 0) return { unit: "years", count: years } as const;
  const months = differenceInMonths(today, birth);
  if (months > 0) return { unit: "months", count: months } as const;
  return { unit: "newborn", count: 0 } as const;
}

const species = ["Dog", "Cat", "Rabbit", "Hamster", "Bird", "Fish"] as const;

export function knownSpecies(value: string) {
  return species.find((name) => name === value);
}
