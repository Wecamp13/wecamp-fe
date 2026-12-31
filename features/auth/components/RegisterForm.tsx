"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, Info } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ErrorInput from "@/components/ErrorInput";

import useAuth from "../hooks/use-auth";
import { AuthRegisterSchema } from "../schemas/auth.schemas";
import type { AuthRegisterFormValues } from "../schemas/auth.schemas";
import { toast } from "@/components/ui/toast";
import { AuthService } from "@/api/auth-service";
import { clearAuthSession, restoreSession } from "@/api/auth-session";
import { useAuthStore } from "@/stores/use-auth-store";
import { getSafeNextPath, withNextPath } from "../utils/get-redirect-path";
import { VisitRequestNotice } from "@/features/appointments/components/VisitRequestNotice";

// const
const PETCARE_PRIMARY = "#853653";
const PETCARE_PRIMARY_HOVER = "#6F2D45";

function translateFieldError(
  error: FieldError | undefined,
  t: (key: string) => string
): FieldError | undefined {
  if (!error?.message) {
    return error;
  }

  return {
    ...error,
    message: t(`validation.${error.message}`),
  };
}

export default function RegisterForm() {
  const t = useTranslations("auth_register");
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const next = getSafeNextPath(useSearchParams().get("next"));

  const { useAuthRegister, useAuthLogin } = useAuth();
  const { mutate: registerUser, isPending: isRegistering } = useAuthRegister();
  const { mutateAsync: login, isPending: isSigningIn } = useAuthLogin();
  const isPending = isRegistering || isSigningIn;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AuthRegisterFormValues>({
    resolver: zodResolver(AuthRegisterSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      password: "",
      confirm_password: "",
      role: "CUSTOMER",
    },
  });

  const onSubmit = (data: AuthRegisterFormValues) => {
    registerUser(data, {
      onSuccess: () => {
        reset();
        toast.add({
          type: "success",
          description: t("success"),
          priority: "high",
        });
        if (next) void signIn(data);
        else router.replace("/login");
      },
    });
  };

  // Someone in the middle of a task skips the login page. The register page
  // sends them to `next` once the session is ready.
  const signIn = async ({ email, password }: AuthRegisterFormValues) => {
    try {
      const { data } = await login({ email, password });

      clearAuthSession();
      useAuthStore.getState().setLoading();
      AuthService.saveTokens(data.access_token, data.refresh_token);

      if (await restoreSession()) return;
    } catch {
      // The account exists, so signing in by hand still works.
    }
    router.replace(withNextPath("/login", next));
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

      <div className="mt-4 empty:hidden">
        <VisitRequestNotice />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-4 space-y-3"
      >
        {/* full name */}
        <div className="space-y-1.5">
          <Label htmlFor="full_name" className="text-sm font-semibold">
            {t("full_name.label")}
          </Label>

          <Input
            id="full_name"
            type="text"
            placeholder={t("full_name.placeholder")}
            autoComplete="name"
            {...register("full_name")}
          />

          <ErrorInput
            inputError={translateFieldError(errors.full_name, t)}
          />
        </div>

        {/* email */}
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-sm font-semibold">
            {t("email.label")}
          </Label>

          <Input
            id="email"
            type="email"
            placeholder={t("email.placeholder")}
            autoComplete="email"
            {...register("email")}
          />

          <ErrorInput inputError={translateFieldError(errors.email, t)} />
        </div>

        {/* phone */}
        <div className="space-y-1.5">
          <Label htmlFor="phone" className="text-sm font-semibold">
            {t("phone.label")}
          </Label>

          <Input
            id="phone"
            type="tel"
            placeholder={t("phone.placeholder")}
            autoComplete="tel"
            {...register("phone")}
          />

          <ErrorInput inputError={translateFieldError(errors.phone, t)} />
        </div>

        {/* password */}
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-sm font-semibold">
            {t("password.label")}
          </Label>

          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={t("password.placeholder")}
              autoComplete="new-password"
              className="pr-11"
              {...register("password")}
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={
                showPassword ? t("password.hide") : t("password.show")
              }
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>

          <ErrorInput
            inputError={translateFieldError(errors.password, t)}
          />
        </div>

        {/* confirm password */}
        <div className="space-y-1.5">
          <Label htmlFor="confirm_password" className="text-sm font-semibold">
            {t("confirm_password.label")}
          </Label>

          <div className="relative">
            <Input
              id="confirm_password"
              type={showConfirmPassword ? "text" : "password"}
              placeholder={t("confirm_password.placeholder")}
              autoComplete="new-password"
              className="pr-11"
              {...register("confirm_password")}
            />

            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={
                showConfirmPassword
                  ? t("confirm_password.hide")
                  : t("confirm_password.show")
              }
            >
              {showConfirmPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>

          <ErrorInput
            inputError={translateFieldError(errors.confirm_password, t)}
          />
        </div>

        <div className="mt-3 rounded-lg border border-border bg-muted/50 p-3">
          <div className="mb-2 flex items-center gap-2">
            <Info className="size-4 text-primary" />
            <p className="text-xs font-semibold text-foreground">
              {t("password.securityTitle")}
            </p>
          </div>

          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li>• {t("password.securityTips.minLength")}</li>
            <li>• {t("password.securityTips.complexity")}</li>
          </ul>
        </div>

        {/* register btn */}
        <Button
          type="submit"
          disabled={isPending}
          className="w-full text-base font-semibold"
          style={{ backgroundColor: PETCARE_PRIMARY }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = PETCARE_PRIMARY_HOVER;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
          }}
        >
          {isPending ? t("submitting") : t("submit")}
        </Button>
      </form>

      {/* login */}
      <div className="mt-4 border-t border-border pt-4 text-center text-sm text-muted-foreground">
        {t("login.description")}{" "}
        <Link
          href={withNextPath("/login", next)}
          className="font-semibold text-primary hover:underline"
        >
          {t("login.link")}
        </Link>
      </div>
    </>
  );
}
