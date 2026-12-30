"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Pencil } from "lucide-react";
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
import type {
  ClinicService,
  UpdateClinicServiceRequest,
} from "../api/clinic-services-api";
import { useUpdateClinicService } from "../hooks/use-clinic-services";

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

export function EditClinicServiceForm({
  clinicId,
  service,
  iconOnly = false,
}: {
  clinicId: string;
  service: ClinicService;
  iconOnly?: boolean;
}) {
  const t = useTranslations("clinicServices.editForm");
  const canManageServices = useSyncExternalStore(
    subscribeToAuthChanges,
    getCanManageServices,
    () => false
  );
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(service.name);
  const [description, setDescription] = useState(service.description ?? "");
  const [symptoms, setSymptoms] = useState(service.symptoms ?? "");
  const [price, setPrice] = useState(String(service.price));
  const [durationMinutes, setDurationMinutes] = useState(
    String(service.duration_minutes)
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const updateMutation = useUpdateClinicService(clinicId, service.id);

  function getSubmitError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.statusCode === 400) {
        return t("invalidData");
      }
      if (error.statusCode === 403) {
        return t("forbidden");
      }
      if (error.statusCode === 404) {
        return t("notFound");
      }
    }

    return t("error");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitLock.current || updateMutation.isPending) {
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
    if (!price.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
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

    const request: UpdateClinicServiceRequest = {};
    if (name.trim() !== service.name) {
      request.name = name.trim();
    }

    const nextDescription = description.trim() || null;
    if (nextDescription !== service.description) {
      request.description = nextDescription;
    }

    const nextSymptoms = symptoms.trim() || null;
    if (nextSymptoms !== service.symptoms) {
      request.symptoms = nextSymptoms;
    }
    if (parsedPrice !== service.price) {
      request.price = parsedPrice;
    }
    if (parsedDuration !== service.duration_minutes) {
      request.duration_minutes = parsedDuration;
    }
    if (Object.keys(request).length === 0) {
      setSubmitError(t("noChanges"));
      return;
    }

    submitLock.current = true;

    try {
      await updateMutation.mutateAsync(request);
      toast.add({ type: "success", title: t("success") });
      setOpen(false);
    } catch (error) {
      setSubmitError(getSubmitError(error));
    } finally {
      submitLock.current = false;
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (updateMutation.isPending) {
      return;
    }

    setOpen(nextOpen);
    if (nextOpen) {
      setSubmitError(null);
      setFieldErrors({});
      setName(service.name);
      setDescription(service.description ?? "");
      setSymptoms(service.symptoms ?? "");
      setPrice(String(service.price));
      setDurationMinutes(String(service.duration_minutes));
    }
  }

  if (!canManageServices || !clinicId.trim()) {
    return null;
  }

  return (
    <div className={iconOnly ? "contents" : "flex flex-col items-start gap-2"}>
      <Button
        type="button"
        variant={iconOnly ? "ghost" : "outline"}
        size={iconOnly ? "icon" : "default"}
        className={
          iconOnly
            ? "h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground"
            : "border-input text-foreground hover:bg-secondary hover:text-secondary-foreground"
        }
        aria-label={iconOnly ? t("openButton") : undefined}
        title={iconOnly ? t("openButton") : undefined}
        onClick={() => handleOpenChange(true)}
      >
        {iconOnly ? (
          <Pencil aria-hidden className="h-4 w-4" />
        ) : (
          t("openButton")
        )}
      </Button>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-[#E8DEE4] bg-white p-6 sm:p-7 lg:max-w-3xl lg:p-8 text-[#291F2B] dark:border-border dark:bg-card dark:text-card-foreground">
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
                htmlFor={`clinic-service-${service.id}-name`}
                className="text-sm font-medium text-[#291F2B] dark:text-foreground"
              >
                {t("name")}
              </label>
              <Input
                id={`clinic-service-${service.id}-name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name
                    ? `clinic-service-${service.id}-name-error`
                    : undefined
                }
              />
              {fieldErrors.name ? (
                <p
                  id={`clinic-service-${service.id}-name-error`}
                  className="text-sm text-destructive"
                >
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label
                htmlFor={`clinic-service-${service.id}-description`}
                className="text-sm font-medium text-[#291F2B] dark:text-foreground"
              >
                {t("descriptionLabel")}
              </label>
              <Textarea
                id={`clinic-service-${service.id}-description`}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                className="min-h-24"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor={`clinic-service-${service.id}-symptoms`}
                className="text-sm font-medium text-[#291F2B] dark:text-foreground"
              >
                {t("symptomsLabel")}
              </label>
              <Textarea
                id={`clinic-service-${service.id}-symptoms`}
                value={symptoms}
                onChange={(event) => setSymptoms(event.target.value)}
                placeholder={t("symptomsPlaceholder")}
                maxLength={1000}
                rows={3}
                className="min-h-20"
                aria-invalid={Boolean(fieldErrors.symptoms)}
                aria-describedby={`clinic-service-${service.id}-symptoms-hint`}
              />
              <p
                id={`clinic-service-${service.id}-symptoms-hint`}
                className="text-xs leading-5 text-[#665B66] dark:text-muted-foreground"
              >
                {t("symptomsHint")}
              </p>
              {fieldErrors.symptoms ? (
                <p
                  id={`clinic-service-${service.id}-symptoms-error`}
                  className="text-sm text-destructive"
                >
                  {fieldErrors.symptoms}
                </p>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor={`clinic-service-${service.id}-price`}
                  className="text-sm font-medium text-[#291F2B] dark:text-foreground"
                >
                  {t("price")}
                </label>
                <Input
                  id={`clinic-service-${service.id}-price`}
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.price)}
                  aria-describedby={
                    fieldErrors.price
                      ? `clinic-service-${service.id}-price-error`
                      : undefined
                  }
                />
                {fieldErrors.price ? (
                  <p
                    id={`clinic-service-${service.id}-price-error`}
                    className="text-sm text-destructive"
                  >
                    {fieldErrors.price}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`clinic-service-${service.id}-duration`}
                  className="text-sm font-medium text-[#291F2B] dark:text-foreground"
                >
                  {t("duration")}
                </label>
                <Input
                  id={`clinic-service-${service.id}-duration`}
                  type="number"
                  inputMode="numeric"
                  step="1"
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(event.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.durationMinutes)}
                  aria-describedby={
                    fieldErrors.durationMinutes
                      ? `clinic-service-${service.id}-duration-error`
                      : undefined
                  }
                />
                {fieldErrors.durationMinutes ? (
                  <p
                    id={`clinic-service-${service.id}-duration-error`}
                    className="text-sm text-destructive"
                  >
                    {fieldErrors.durationMinutes}
                  </p>
                ) : null}
              </div>
            </div>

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
                disabled={updateMutation.isPending}
                onClick={() => handleOpenChange(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                className="bg-[#853653] text-white hover:bg-[#6F2D45] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80"
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? t("submitting") : t("submit")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
