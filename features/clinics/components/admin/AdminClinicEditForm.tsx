"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { FieldError } from "react-hook-form";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ErrorInput from "@/components/ErrorInput";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";

import ClinicLogoUpload from "../clinic-register/ClinicLogoUpload";
import ClinicLocationPicker from "../clinic-register/ClinicLocationPicker";
import { useUpdateClinic } from "../../hooks/use-update-clinic";
import {
  clinicToEditFormValues,
  editClinicFormSchema,
  toUpdateClinicPayload,
  type EditClinicFormValues,
} from "../../schemas/edit-clinic.schema";
import type { Clinic } from "../../types/clinic.types";

const PETCARE_PRIMARY = "#853653";
const PETCARE_PRIMARY_HOVER = "#6F2D45";

function translateFieldError(
  error: FieldError | undefined,
  t: (key: string) => string,
): FieldError | undefined {
  if (!error?.message) {
    return error;
  }

  return { ...error, message: t(`errors.${error.message}`) };
}

function parseOptionalCoordinate(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (trimmed === "") {
    return undefined;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function clinicAdminErrorKey(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "generic";
  }

  switch (error.statusCode) {
    case 400:
      return "invalid";
    case 401:
      return "unauthorized";
    case 403:
      return "forbidden";
    case 404:
      return "notFound";
    default:
      return "generic";
  }
}

interface AdminClinicEditFormProps {
  clinic: Clinic;
  area?: "admin" | "clinic-admin";
}

export function AdminClinicEditForm({
  clinic,
  area = "admin",
}: AdminClinicEditFormProps) {
  const t = useTranslations("clinics.admin.edit");
  const clinicAdminT = useTranslations("clinics.clinicAdmin.edit");
  const isClinicAdmin = area === "clinic-admin";
  const router = useRouter();
  const { mutate: updateClinic, isPending } = useUpdateClinic();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<EditClinicFormValues>({
    resolver: zodResolver(editClinicFormSchema),
    mode: "onChange",
    defaultValues: clinicToEditFormValues(clinic),
  });
  const savedFormValuesKey = JSON.stringify(clinicToEditFormValues(clinic));

  // Next.js cacheComponents keeps this client form alive across Cancel /
  // list navigation. Effects reconnect when the preserved route is shown
  // again, so reset to the last saved clinic and drop unsaved map changes.
  useEffect(() => {
    reset(JSON.parse(savedFormValuesKey) as EditClinicFormValues);
  }, [reset, savedFormValuesKey]);

  const logoUrl = useWatch({ control, name: "logo_url" }) || undefined;
  const latitude = parseOptionalCoordinate(
    useWatch({ control, name: "latitude" }),
  );
  const longitude = parseOptionalCoordinate(
    useWatch({ control, name: "longitude" }),
  );
  const isBusy = isPending || isSubmitting;

  const onSubmit = (values: EditClinicFormValues) => {
    setSubmitError(null);

    updateClinic(
      { id: clinic.id, payload: toUpdateClinicPayload(values) },
      {
        onSuccess: (updatedClinic) => {
          toast.add({
            type: "success",
            description: t("success"),
            priority: "high",
          });
          // CLINIC_ADMIN has no clinic list to return to, so stay on the form.
          if (isClinicAdmin) {
            reset(clinicToEditFormValues(updatedClinic));
            return;
          }
          router.push("/admin/clinics");
        },
        onError: (error) => {
          // The Axios interceptor already shows a toast for HTTP errors.
          setSubmitError(
            isClinicAdmin
              ? clinicAdminT(`errors.${clinicAdminErrorKey(error)}`)
              : t("error"),
          );
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("optionalHint")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-0">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="clinic-edit-name" className="text-sm font-semibold">
                {t("fields.name.label")}
                <span className="ml-1 text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <Input
                id="clinic-edit-name"
                type="text"
                placeholder={t("fields.name.placeholder")}
                autoComplete="organization"
                disabled={isBusy}
                {...register("name")}
              />
              <ErrorInput inputError={translateFieldError(errors.name, t)} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="clinic-edit-phone" className="text-sm font-semibold">
                {t("fields.phone.label")}
              </Label>
              <Input
                id="clinic-edit-phone"
                type="tel"
                placeholder={t("fields.phone.placeholder")}
                autoComplete="tel"
                disabled={isBusy}
                {...register("phone")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="clinic-edit-email" className="text-sm font-semibold">
                {t("fields.email.label")}
              </Label>
              <Input
                id="clinic-edit-email"
                type="email"
                placeholder={t("fields.email.placeholder")}
                autoComplete="email"
                disabled={isBusy}
                {...register("email")}
              />
              <ErrorInput inputError={translateFieldError(errors.email, t)} />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label
                htmlFor="clinic-edit-description"
                className="text-sm font-semibold"
              >
                {t("fields.description.label")}
              </Label>
              <Textarea
                id="clinic-edit-description"
                rows={3}
                placeholder={t("fields.description.placeholder")}
                disabled={isBusy}
                {...register("description")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <ClinicLogoUpload
                value={logoUrl}
                onChange={(value) =>
                  setValue("logo_url", value ?? "", { shouldDirty: true })
                }
                disabled={isBusy}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label
                htmlFor="clinic-edit-address"
                className="text-sm font-semibold"
              >
                {t("fields.address.label")}
              </Label>
              <Input
                id="clinic-edit-address"
                type="text"
                placeholder={t("fields.address.placeholder")}
                autoComplete="street-address"
                disabled={isBusy}
                {...register("address")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="clinic-edit-city" className="text-sm font-semibold">
                {t("fields.city.label")}
              </Label>
              <Input
                id="clinic-edit-city"
                type="text"
                placeholder={t("fields.city.placeholder")}
                autoComplete="address-level2"
                disabled={isBusy}
                {...register("city")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <ClinicLocationPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setValue("latitude", lat === undefined ? "" : String(lat), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  setValue("longitude", lng === undefined ? "" : String(lng), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
                disabled={isBusy}
                labels={{
                  label: t("fields.location.label"),
                  description: t("fields.location.description"),
                  clickToSelect: t("fields.location.click_to_select"),
                  mapUnavailable: t("fields.location.map_unavailable"),
                  disabled: t("fields.location.disabled"),
                  latitude: t("fields.location.latitude"),
                  longitude: t("fields.location.longitude"),
                }}
              />
              <ErrorInput
                inputError={translateFieldError(errors.latitude, t)}
              />
              <ErrorInput
                inputError={translateFieldError(errors.longitude, t)}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col items-stretch gap-3 border-t pt-4 sm:flex-row sm:justify-end">
          {submitError ? (
            <p role="alert" className="text-sm text-destructive sm:mr-auto">
              {submitError}
            </p>
          ) : null}
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              reset(clinicToEditFormValues(clinic));
              setSubmitError(null);
              if (!isClinicAdmin) {
                router.push("/admin/clinics");
              }
            }}
            disabled={isBusy || (isClinicAdmin && !isDirty)}
            className="h-10 px-6"
          >
            {isClinicAdmin ? clinicAdminT("discard") : t("buttons.cancel")}
          </Button>
          <Button
            type="submit"
            disabled={isBusy}
            className="h-10 px-4 text-sm font-medium whitespace-nowrap"
            style={{ backgroundColor: PETCARE_PRIMARY }}
            onMouseEnter={(event) => {
              if (!event.currentTarget.disabled) {
                event.currentTarget.style.backgroundColor = PETCARE_PRIMARY_HOVER;
              }
            }}
            onMouseLeave={(event) => {
              if (!event.currentTarget.disabled) {
                event.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
              }
            }}
          >
            {isBusy ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                {t("buttons.saving")}
              </>
            ) : (
              t("buttons.save")
            )}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
