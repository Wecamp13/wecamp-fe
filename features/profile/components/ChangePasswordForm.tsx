"use client";

import { useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ErrorInput from "@/components/ErrorInput";
import { toast } from "@/components/ui/toast";

import useUserProfile from "../hooks/use-user-profile";
import {
  changePasswordSchema,
  ChangePasswordFormValues,
} from "../schemas/profile-user.schemas";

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

export default function ChangePasswordForm() {
  const t = useTranslations("profile");
  const router = useRouter();

  const { useChangePassword } = useUserProfile();
  const changePasswordMutation = useChangePassword();

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      old_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const isPending = changePasswordMutation.isPending;

  function onSubmit(data: ChangePasswordFormValues) {
    changePasswordMutation.mutate(data, {
      onSuccess: () => {
        toast.add({
          type: "success",
          description: t("change_password_success"),
          priority: "high",
        });
        reset();
        router.push("/profile");
      },
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="old_password" className="text-sm font-semibold">
          {t("old_password")}
          <span className="text-destructive ml-1" aria-hidden="true">
            *
          </span>
        </Label>
        <div className="relative">
          <Input
            id="old_password"
            type={showOldPassword ? "text" : "password"}
            placeholder={t("old_password_placeholder")}
            autoComplete="current-password"
            className="pr-11"
            {...register("old_password")}
            disabled={isPending}
          />
          <button
            type="button"
            onClick={() => setShowOldPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={
              showOldPassword ? t("password_hide") : t("password_show")
            }
          >
            {showOldPassword ? (
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
        <ErrorInput
          inputError={translateFieldError(errors.old_password, t)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="new_password" className="text-sm font-semibold">
          {t("new_password")}
          <span className="text-destructive ml-1" aria-hidden="true">
            *
          </span>
        </Label>
        <div className="relative">
          <Input
            id="new_password"
            type={showNewPassword ? "text" : "password"}
            placeholder={t("new_password_placeholder")}
            autoComplete="new-password"
            className="pr-11"
            {...register("new_password")}
            disabled={isPending}
          />
          <button
            type="button"
            onClick={() => setShowNewPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={
              showNewPassword ? t("password_hide") : t("password_show")
            }
          >
            {showNewPassword ? (
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
        <ErrorInput
          inputError={translateFieldError(errors.new_password, t)}
        />
      </div>

      <div className="rounded-lg border border-muted bg-muted/50 p-4">
        <h3 className="text-sm font-semibold text-foreground">
          {t("password_tips_title")}
        </h3>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          <li className="flex items-start gap-1">
            <span className="shrink-0 pt-0.5">•</span>
            {t("password_tip_min_length")}
          </li>
          <li className="flex items-start gap-1">
            <span className="shrink-0 pt-0.5">•</span>
            {t("password_tip_mix_case")}
          </li>
          <li className="flex items-start gap-1">
            <span className="shrink-0 pt-0.5">•</span>
            {t("password_tip_different")}
          </li>
        </ul>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm_password" className="text-sm font-semibold">
          {t("confirm_password")}
          <span className="text-destructive ml-1" aria-hidden="true">
            *
          </span>
        </Label>
        <div className="relative">
          <Input
            id="confirm_password"
            type={showConfirmPassword ? "text" : "password"}
            placeholder={t("confirm_password_placeholder")}
            autoComplete="new-password"
            className="pr-11"
            {...register("confirm_password")}
            disabled={isPending}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={
              showConfirmPassword ? t("password_hide") : t("password_show")
            }
          >
            {showConfirmPassword ? (
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
        <ErrorInput
          inputError={translateFieldError(errors.confirm_password, t)}
        />
      </div>

      <CardFooter className="flex justify-end gap-3 border-t pt-4 mt-6 bg-inherit dark:bg-inherit">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/profile")}
          disabled={isPending}
          className="h-10 px-6"
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="h-10 px-4 text-sm font-medium whitespace-nowrap"
          style={{ backgroundColor: PETCARE_PRIMARY }}
          onMouseEnter={(e) => {
            if (!e.currentTarget.disabled) {
              e.currentTarget.style.backgroundColor = PETCARE_PRIMARY_HOVER;
            }
          }}
          onMouseLeave={(e) => {
            if (!e.currentTarget.disabled) {
              e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
            }
          }}
        >
          {isPending ? (
            <>
              <Loader2
                className="h-4 w-4 mr-2 animate-spin"
                aria-hidden="true"
              />
              {t("changing_password")}
            </>
          ) : (
            t("change_password")
          )}
        </Button>
      </CardFooter>
    </form>
  );
}
