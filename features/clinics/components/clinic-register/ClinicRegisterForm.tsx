"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Building2, Loader2, MapPin, LogIn, LogOut } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ErrorInput from "@/components/ErrorInput";
import { toast } from "@/components/ui/toast";
import type { FieldError } from "react-hook-form";

import { AuthService } from "@/api/auth-service";
import {
  clearAuthSession,
  refreshSession,
  type AuthSession,
} from "@/api/auth-session";
import useAuth from "@/features/auth/hooks/use-auth";
import { resolvePostLoginPath } from "@/features/auth/utils/get-redirect-path";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import useClinicRegister from "@/features/clinics/hooks/use-clinic-register";
import ClinicLogoUpload from "./ClinicLogoUpload";
import ClinicLocationPicker from "./ClinicLocationPicker";
import {
  ClinicRegisterSchema,
  type ClinicRegisterFormValues,
} from "@/features/clinics/schemas/clinic-register.schemas";

function trimString(value: unknown) {
  return typeof value === "string" ? value.trim() : value;
}

function emptyToUndefined(value: unknown) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function translateFieldError(
  error: FieldError | undefined,
  t: (key: string) => string
): FieldError | undefined {
  if (!error?.message) {
    return error;
  }

  return {
    ...error,
    message: t(`form.errors.${error.message}`),
  };
}

export default function ClinicRegisterForm() {
  const t = useTranslations("clinicRegister");
  const tIndex = useTranslations("index");
  const router = useRouter();
  const queryClient = useQueryClient();

  const { useAuthLogout } = useAuth();
  const { mutate: logout, isPending: isLoggingOut } = useAuthLogout();

  const profile = useProfileIdentity();

  const isAuthLoading =
    profile.isPending || (profile.isError && profile.isFetching);
  const isAuthenticated = !!AuthService.getAccessToken();
  const userRoles = profile.isSuccess
    ? profile.data.roles
    : AuthService.getRoles();
  const hasCustomerRole = userRoles.includes("CUSTOMER");
  const canRegister = isAuthenticated && hasCustomerRole && !isAuthLoading;

  const { mutate: registerClinic, isPending } = useClinicRegister();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ClinicRegisterFormValues>({
    resolver: zodResolver(ClinicRegisterSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      description: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      latitude: undefined,
      longitude: undefined,
      logo_url: undefined,
    },
  });

  const logoUrl = useWatch({ control, name: "logo_url" }) ?? undefined;
  const latitude = useWatch({ control, name: "latitude" }) ?? undefined;
  const longitude = useWatch({ control, name: "longitude" }) ?? undefined;

  const isBusy = isPending || isSubmitting;

  const handleLogout = () => {
    const refreshToken = AuthService.getRefreshToken();

    const redirectToLogin = () => {
      clearAuthSession();
      router.replace("/login");
    };

    if (!refreshToken) {
      redirectToLogin();
      return;
    }

    logout(
      { refresh_token: refreshToken },
      {
        onSuccess: redirectToLogin,
        onError: redirectToLogin,
      }
    );
  };

  const onSubmit = (data: ClinicRegisterFormValues) => {
    if (!isAuthenticated || !hasCustomerRole || isAuthLoading) {
      return;
    }

    setSubmitError(null);

    registerClinic(data, {
      onSuccess: async () => {
        reset();

        // Synchronize the authenticated session so the Header and route guards
        // immediately reflect the newly assigned CLINIC_ADMIN role without a
        // full browser reload. Rotating the token is necessary because backend
        // role guards read the roles embedded in the access token.
        let session: AuthSession | null = null;
        try {
          session = await refreshSession({ forceRefreshToken: true });
        } catch {
          session = null;
        }

        // Refresh any cached profile/role reads so they pick up the latest
        // user information, including the newly assigned role.
        void queryClient.invalidateQueries({ queryKey: ["profile", "identity"] });
        void queryClient.invalidateQueries({ queryKey: ["user-profile"] });
        void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        void queryClient.invalidateQueries({ queryKey: ["clinics"] });

        if (!session) {
          toast.add({
            type: "error",
            description: t("form.sessionSyncFailed"),
            priority: "high",
          });
          // Stay on the current page; do not navigate to a CLINIC_ADMIN route
          // with stale authentication state.
          return;
        }

        toast.add({
          type: "success",
          description: t("form.success"),
          priority: "high",
        });

        // Navigate to the role-appropriate destination now that the session
        // reflects the new CLINIC_ADMIN role.
        router.replace(resolvePostLoginPath(session.roles));
      },
      onError: () => {
        setSubmitError(t("form.error"));
      },
    });
  };

  let authMessage: React.ReactNode = null;
  let authAction: React.ReactNode = null;

  if (!isAuthLoading) {
    if (!isAuthenticated) {
      authMessage = (
        <p role="alert" className="text-sm text-muted-foreground">
          {t("access.signInRequired")}
        </p>
      );
      authAction = (
        <Link href="/login">
          <Button className="w-full justify-center bg-[#853653] text-white hover:bg-[#6F2D45] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80">
            <LogIn className="h-4 w-4 mr-2" aria-hidden="true" />
            {t("access.signIn")}
          </Button>
        </Link>
      );
    } else if (!hasCustomerRole) {
      authMessage = (
        <p role="alert" className="text-sm text-muted-foreground">
          {t("access.forbidden")}
        </p>
      );
      authAction = (
        <Button
          onClick={handleLogout}
          variant="destructive"
          className="w-full"
          disabled={isLoggingOut}
        >
          <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
          {isLoggingOut ? tIndex("logging_out") : tIndex("logout")}
        </Button>
      );
    }
  }

  const sectionHeadingClass =
    "flex items-center gap-2 text-sm font-semibold text-foreground";
  const sectionIconClass =
    "size-4 shrink-0 text-[#853653] dark:text-primary-foreground";
  const labelClass = "text-sm font-semibold";

  return (
    <Card className="min-w-0 shadow-[0_2px_12px_rgba(0,0,0,0.04)] transition-shadow duration-300 hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)]">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-foreground sm:text-xl">
          {t("form.title")}
        </CardTitle>
        <CardDescription>{t("form.description")}</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-6 pt-0">
          <p className="text-xs text-muted-foreground">
            {t("form.optionalHint")}
          </p>

          {/* Basic information */}
          <div className="space-y-4">
            <h3 className={sectionHeadingClass}>
              <Building2 className={sectionIconClass} aria-hidden="true" />
              {t("form.sections.basic")}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="clinic-name" className={labelClass}>
                  {t("form.fields.name.label")}
                  <span className="ml-1 text-destructive" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="clinic-name"
                  type="text"
                  placeholder={t("form.fields.name.placeholder")}
                  autoComplete="organization"
                  disabled={isBusy}
                  {...register("name", { setValueAs: trimString })}
                />
                <ErrorInput inputError={translateFieldError(errors.name, t)} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="clinic-phone" className={labelClass}>
                  {t("form.fields.phone.label")}
                  <span className="ml-1 text-destructive" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="clinic-phone"
                  type="tel"
                  placeholder={t("form.fields.phone.placeholder")}
                  autoComplete="tel"
                  disabled={isBusy}
                  {...register("phone", { setValueAs: trimString })}
                />
                <ErrorInput inputError={translateFieldError(errors.phone, t)} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="clinic-email" className={labelClass}>
                  {t("form.fields.email.label")}
                  <span className="ml-1 text-destructive" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="clinic-email"
                  type="email"
                  placeholder={t("form.fields.email.placeholder")}
                  autoComplete="email"
                  disabled={isBusy}
                  {...register("email", { setValueAs: trimString })}
                />
                <ErrorInput inputError={translateFieldError(errors.email, t)} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="clinic-description" className={labelClass}>
                  {t("form.fields.description.label")}
                </Label>
                <Textarea
                  id="clinic-description"
                  rows={3}
                  placeholder={t("form.fields.description.placeholder")}
                  disabled={isBusy}
                  {...register("description", {
                    setValueAs: emptyToUndefined,
                  })}
                />
                <ErrorInput inputError={errors.description} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <ClinicLogoUpload
                  value={logoUrl}
                  onChange={(value) => setValue("logo_url", value)}
                  disabled={isBusy}
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-4 border-t border-border pt-5">
            <h3 className={sectionHeadingClass}>
              <MapPin className={sectionIconClass} aria-hidden="true" />
              {t("form.sections.location")}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="clinic-address" className={labelClass}>
                  {t("form.fields.address.label")}
                  <span className="ml-1 text-destructive" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="clinic-address"
                  type="text"
                  placeholder={t("form.fields.address.placeholder")}
                  autoComplete="street-address"
                  disabled={isBusy}
                  {...register("address", { setValueAs: trimString })}
                />
                <ErrorInput
                  inputError={translateFieldError(errors.address, t)}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="clinic-city" className={labelClass}>
                  {t("form.fields.city.label")}
                  <span className="ml-1 text-destructive" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="clinic-city"
                  type="text"
                  placeholder={t("form.fields.city.placeholder")}
                  autoComplete="address-level2"
                  disabled={isBusy}
                  {...register("city", { setValueAs: trimString })}
                />
                <ErrorInput inputError={translateFieldError(errors.city, t)} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <ClinicLocationPicker
                  latitude={latitude}
                  longitude={longitude}
                  onChange={(lat, lng) => {
                    setValue("latitude", lat);
                    setValue("longitude", lng);
                  }}
                  disabled={isBusy}
                  required
                  latitudeError={errors.latitude}
                  longitudeError={errors.longitude}
                />
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-3 border-t pt-4">
          {submitError ? (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={!canRegister || isBusy}
            className="h-11 w-full text-base font-semibold bg-[#853653] text-white hover:bg-[#6F2D45] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80 disabled:bg-[#4D3A42] disabled:text-[#A98B94] disabled:cursor-not-allowed dark:disabled:bg-primary/50 dark:disabled:text-primary-foreground/60"
          >
            {isBusy ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {t("form.submitting")}
              </>
            ) : (
              t("form.submit")
            )}
          </Button>

          <p className="text-center text-xs leading-5 text-muted-foreground">
            {t("form.confirmation")}
          </p>

          {authMessage}
          {authAction}
        </CardFooter>
      </form>
    </Card>
  );
}
