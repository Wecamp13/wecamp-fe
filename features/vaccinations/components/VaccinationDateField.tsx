import { useTranslations } from "next-intl";
import { addDays, parseISO } from "date-fns";
import { DatePickerField } from "@/components/ui/date-picker";

export function VaccinationDateField({ label, value, onChange, error, id, required, inputRef, after }: {
  after?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  id: string;
  required: boolean;
  inputRef: React.Ref<HTMLButtonElement>;
}) {
  const t = useTranslations("vaccinations");
  const selected = value ? parseISO(value) : undefined;
  const earliest = after ? addDays(parseISO(after), 1) : undefined;
  const defaultMonth =
    selected && (!earliest || selected >= earliest) ? selected : earliest;

  return (
    <DatePickerField
      id={id}
      label={label}
      value={value}
      onChange={onChange}
      required={required}
      error={error}
      inputRef={inputRef}
      minDate={earliest}
      defaultMonth={defaultMonth}
      clearable
      clearLabel={t("clearDate")}
      placeholder={t("chooseDate")}
    />
  );
}