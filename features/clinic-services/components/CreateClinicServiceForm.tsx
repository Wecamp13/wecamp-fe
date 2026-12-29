"use client";

import {
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useTranslations } from "next-intl";
import { AuthService } from "@/api/auth-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/errors";
import { toast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateClinicService } from "../hooks/use-clinic-services";

type FieldErrors = Partial<
  Record<"name" | "symptoms" | "price" | "durationMinutes", string>
>;

const SERVICE_MANAGER_ROLES = ["ADMIN", "CLINIC_ADMIN"] as const;

function subscribeToAuthChanges() {
  return () => {};
}

function getCanManageServices() {
  return AuthService.hasAnyRole(SERVICE_MANAGER_ROLES);
}

export function CreateClinicServiceForm({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinicServices.createForm");
  const canManageServices = useSyncExternalStore(
    subscribeToAuthChanges,
    getCanManageServices,
    () => false,
  );
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [price, setPrice] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const createMutation = useCreateClinicService(clinicId);

  function resetForm() {
    setName("");
    setDescription("");
    setSymptoms("");
    setPrice("");
    setDurationMinutes("");
    setIsActive(true);
    setFieldErrors({});
    setSubmitError(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (createMutation.isPending) {
      return;
    }

    setOpen(nextOpen);

    if (nextOpen) {
      setSubmitError(null);
    }
  }

  function getSubmitError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.statusCode === 400) {
        return t("invalidData");
      }
      if (error.statusCode === 403) {
        return t("forbidden");
      }
      if (error.statusCode === 404) {
        return t("clinicNotFound");
      }
    }

    return t("error");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitLock.current || createMutation.isPending) {
      return;
    }

    const errors: FieldErrors = {};
    const parsedPrice = Number(price);
    const parsedDuration = Number(durationMinutes);

    if (!name.trim()) {
      errors.name = t("nameRequired");
    }
    if (symptoms.trim().length > 1000) {
      errors.symptoms = t("symptomsTooLong");
    }
    if (!price.trim()) {
      errors.price = t("priceRequired");
    } else if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.price = t("priceInvalid");
    }
    if (
      !durationMinutes.trim() ||
      !Number.isInteger(parsedDuration) ||
      parsedDuration <= 0
    ) {
      errors.durationMinutes = t("durationInvalid");
    }

    setFieldErrors(errors);
    setSubmitError(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    submitLock.current = true;

    try {
      await createMutation.mutateAsync({
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(symptoms.trim() ? { symptoms: symptoms.trim() } : {}),
        price: parsedPrice,
        duration_minutes: parsedDuration,
        is_active: isActive,
      });

      resetForm();
      toast.add({ type: "success", title: t("success") });
      setOpen(false);
    } catch (error) {
      setSubmitError(getSubmitError(error));
    } finally {
      submitLock.current = false;
    }
  }

  if (!canManageServices || !clinicId.trim()) {
    return null;
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        className="rounded-xl bg-[#853653] text-white hover:bg-[#6F2D45] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80"
        onClick={() => handleOpenChange(true)}
      >
        {t("openButton")}
      </Button>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-2xl border border-[#E8DEE4] bg-white p-6 text-[#291F2B] dark:border-border dark:bg-card dark:text-card-foreground">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#291F2B] dark:text-foreground">
              {t("title")}
            </DialogTitle>
            <DialogDescription className="text-[#665B66] dark:text-muted-foreground">
              {t("description")}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="space-y-2">
              <label
                htmlFor="clinic-service-name"
                className="text-sm font-medium text-[#291F2B] dark:text-foreground"
              >
                {t("name")}
              </label>
              <Input
                id="clinic-service-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "clinic-service-name-error" : undefined
                }
              />
              {fieldErrors.name ? (
                <p
                  id="clinic-service-name-error"
                  className="text-sm text-destructive"
                >
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="clinic-service-description"
                className="text-sm font-medium text-[#291F2B] dark:text-foreground"
              >
                {t("descriptionLabel")}
              </label>
              <Textarea
                id="clinic-service-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                className="min-h-24"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="clinic-service-symptoms"
                className="text-sm font-medium text-[#291F2B] dark:text-foreground"
              >
                {t("symptomsLabel")}
              </label>
              <Textarea
                id="clinic-service-symptoms"
                value={symptoms}
                onChange={(event) => setSymptoms(event.target.value)}
                placeholder={t("symptomsPlaceholder")}
                maxLength={1000}
                rows={3}
                className="min-h-20"
                aria-invalid={Boolean(fieldErrors.symptoms)}
                aria-describedby="clinic-service-symptoms-hint"
              />
              <p
                id="clinic-service-symptoms-hint"
                className="text-xs leading-5 text-[#665B66] dark:text-muted-foreground"
              >
                {t("symptomsHint")}
              </p>
              {fieldErrors.symptoms ? (
                <p className="text-sm text-destructive">
                  {fieldErrors.symptoms}
                </p>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="clinic-service-price"
                  className="text-sm font-medium text-[#291F2B] dark:text-foreground"
                >
                  {t("price")}
                </label>
                <Input
                  id="clinic-service-price"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.price)}
                  aria-describedby={
                    fieldErrors.price ? "clinic-service-price-error" : undefined
                  }
                />
                {fieldErrors.price ? (
                  <p
                    id="clinic-service-price-error"
                    className="text-sm text-destructive"
                  >
                    {fieldErrors.price}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="clinic-service-duration"
                  className="text-sm font-medium text-[#291F2B] dark:text-foreground"
                >
                  {t("duration")}
                </label>
                <Input
                  id="clinic-service-duration"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  value={durationMinutes}
                  onChange={(event) =>
                    setDurationMinutes(event.target.value)
                  }
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.durationMinutes)}
                  aria-describedby={
                    fieldErrors.durationMinutes
                      ? "clinic-service-duration-error"
                      : undefined
                  }
                />
                {fieldErrors.durationMinutes ? (
                  <p
                    id="clinic-service-duration-error"
                    className="text-sm text-destructive"
                  >
                    {fieldErrors.durationMinutes}
                  </p>
                ) : null}
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-[#291F2B] dark:text-foreground">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="size-4 accent-primary"
              />
              {t("isActive")}
            </label>

            {submitError ? (
              <p role="alert" className="text-sm text-destructive">
                {submitError}
              </p>
            ) : null}

            <DialogFooter className="-mx-6 -mb-6 mt-6 rounded-b-2xl border-[#E8DEE4] bg-[#FBF8F5] p-5 dark:border-border dark:bg-muted">
              <Button
                type="button"
                variant="outline"
                className="border-[#8F7D88] text-[#291F2B] hover:bg-[#F7E6EB] dark:border-input dark:text-foreground dark:hover:bg-accent dark:hover:text-accent-foreground"
                disabled={createMutation.isPending}
                onClick={() => handleOpenChange(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                className="bg-[#853653] text-white hover:bg-[#6F2D45] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? t("submitting") : t("submit")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
