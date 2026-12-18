"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ErrorInput from "@/components/ErrorInput";

import useAuth from "../hooks/use-auth";
import { AuthRegisterSchema } from "../schemas/auth.schemas";
import type { AuthRegisterFormValues } from "../schemas/auth.schemas";
import { toast } from "@/components/ui/toast";

// const
const PETCARE_PRIMARY = "#8B3657";
const PETCARE_PRIMARY_HOVER = "#6F2945";

export default function RegisterForm() {
  const t = useTranslations("auth_register");
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { useAuthRegister } = useAuth();
  const { mutate: registerUser, isPending } = useAuthRegister();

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
        router.replace("/login");
      },
    });
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-[#1a1a1a]">{t("title")}</h1>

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

          <ErrorInput inputError={errors.full_name} />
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

          <ErrorInput inputError={errors.email} />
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

          <ErrorInput inputError={errors.phone} />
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
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595959] hover:text-[#1a1a1a]"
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

          <ErrorInput inputError={errors.password} />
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
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595959] hover:text-[#1a1a1a]"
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

          <ErrorInput inputError={errors.confirm_password} />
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
      <div className="mt-4 border-t border-[#e7e7e7] pt-4 text-center text-sm text-[#595959]">
        {t("login.description")}{" "}
        <Link
          href="/login"
          className="font-semibold hover:underline"
          style={{ color: PETCARE_PRIMARY }}
        >
          {t("login.link")}
        </Link>
      </div>
    </>
  );
}
