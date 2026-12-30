"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import ErrorInput from "@/components/ErrorInput";

import useAuth from "../hooks/use-auth";
import { AuthLoginSchema } from "../schemas/auth.schemas";
import type { AuthLoginFormValues } from "../schemas/auth.schemas";
import { AuthService } from "@/api/auth-service";
import { clearAuthSession, restoreSession } from "@/api/auth-session";
import { useAuthStore } from "@/stores/use-auth-store";
import { resolvePostLoginPath, withNextPath } from "../utils/get-redirect-path";
import { saveOAuthNextPath, takeOAuthNextPath } from "../utils/oauth-next-path";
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

type LoginFormProps = {
  redirectOnSuccess?: boolean;
};

export default function LoginForm({
  redirectOnSuccess = true,
}: LoginFormProps) {
  const t = useTranslations("auth_login");
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const oauthNotified = useRef(false);

  const [showPassword, setShowPassword] = useState(false);

  const { useAuthLogin } = useAuth();
  const { mutate: login, isPending } = useAuthLogin();

  useEffect(() => {
    const oauthFailed = searchParams.get("error") === "oauth_failed";

    if (!oauthFailed || oauthNotified.current) return;

    oauthNotified.current = true;

    toast.add({
      type: "error",
      description: t("oauth_failed"),
      priority: "high",
    });

    window.history.replaceState(
      null,
      "",
      withNextPath(window.location.pathname, next ?? takeOAuthNextPath())
    );
  }, [searchParams, next, t]);

  // google
  const handleGoogleLogin = () => {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!backendUrl) {
      toast.add({
        type: "error",
        description: t("oauth_failed"),
        priority: "high",
      });
      return;
    }

    // The OAuth flow leaves the app for the backend, so a full page navigation
    // is required. Build an absolute URL so the destination is explicit.
    const googleAuthUrl = new URL("/api/auth/google", backendUrl).toString();

    saveOAuthNextPath(next);
    window.location.assign(googleAuthUrl);
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AuthLoginFormValues>({
    resolver: zodResolver(AuthLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // login
  const onSubmit = (data: AuthLoginFormValues) => {
    login(data, {
      onSuccess: async (response) => {
        const { access_token, refresh_token } = response.data;

        clearAuthSession();
        useAuthStore.getState().setLoading();
        AuthService.saveTokens(access_token, refresh_token);

        const session = await restoreSession();
        reset();

        if (!session) return;

        if (redirectOnSuccess) {
          router.replace(resolvePostLoginPath(session.roles, next));
        }
      },
    });
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>

      <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>

      <div className="mt-4 empty:hidden">
        <VisitRequestNotice />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-4 space-y-3"
      >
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

        {/* pass */}
        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-sm font-semibold">
            {t("password.label")}
          </Label>

          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={t("password.placeholder")}
              autoComplete="current-password"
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

        {/* login btn */}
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

      {/* separator */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />

        <span className="text-xs text-muted-foreground">{t("separator")}</span>

        <div className="h-px flex-1 bg-border" />
      </div>

      {/* google */}
      <Button
        type="button"
        variant="outline"
        className="flex w-full items-center justify-center gap-2"
        onClick={handleGoogleLogin}
      >
        <Image
          src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
          alt="Google"
          width={18}
          height={18}
        />
        {t("google")}
      </Button>

      {/* register */}
      <div className="mt-4 border-t border-border pt-4 text-center text-sm text-muted-foreground">
        {t("register.description")}{" "}
        <Link
          href={withNextPath("/register", next)}
          className="font-semibold text-primary hover:underline"
        >
          {t("register.link")}
        </Link>
      </div>
    </>
  );
}
