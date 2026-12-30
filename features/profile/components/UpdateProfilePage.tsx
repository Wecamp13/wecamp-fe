"use client";

import { useState, useRef, useEffect } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ArrowLeft, Upload, Loader2 } from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import ErrorInput from "@/components/ErrorInput";
import { toast } from "@/components/ui/toast";
import { getInitials } from "./profile-view/utils/profile-view.utils";

import useUserProfile from "../hooks/use-user-profile";
import useMedia from "@/features/media/hooks/use-media";
import {
  updateProfileSchema,
  UpdateProfileFormValues,
} from "../schemas/profile-user.schemas";
import { MediaPurpose } from "@/features/media/types/media.types";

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

export default function UpdateProfilePage() {
  const t = useTranslations("profile");
  const router = useRouter();

  const { useGetProfile } = useUserProfile();
  const { useUpdateProfile } = useUserProfile();
  const { useImageUpload } = useMedia();

  const { data: profile, isLoading, isError, refetch } = useGetProfile();
  const updateProfileMutation = useUpdateProfile();
  const imageUploadMutation = useImageUpload();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      full_name: "",
      phone: "",
      avatar_url: "",
    },
  });

  // Initialize form when profile data is available
  useEffect(() => {
    if (profile) {
      reset({
        full_name: profile.full_name,
        phone: profile.phone,
        avatar_url: profile.avatar_url ?? "",
      });
    }
  }, [profile, reset]);

  // Derive the current avatar URL for display (preview takes precedence over profile)
  const currentAvatarUrl = avatarPreview ?? profile?.avatar_url ?? null;

  if (isLoading) {
    return <UpdateProfileSkeleton />;
  }

  if (isError || !profile) {
    return (
      <div className="customer-shell min-h-screen bg-background">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <div
            className="h-16 w-16 text-destructive mx-auto mb-4"
            aria-hidden="true"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-full w-full"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">
            {t("load_error")}
          </h2>
          <p className="text-muted-foreground mb-6">
            {t("load_error_description")}
          </p>
          <Button
            onClick={() => refetch()}
            variant="outline"
            className="w-full"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="h-4 w-4 mr-2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
            {t("retry")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("back_to_profile")}
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                {t("edit_profile_title")}
              </h1>
              <p className="mt-2 text-muted-foreground">
                {t("edit_profile_description")}
              </p>
            </div>
            {profile.roles && profile.roles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 self-end">
                {profile.roles.map((role) => {
                  const roleConfig: Record<
                    string,
                    { label: string; className: string }
                  > = {
                    CUSTOMER: {
                      label: t("roles.customer"),
                      className: "bg-blue-100 text-blue-700 border-blue-200",
                    },
                    ADMIN: {
                      label: t("roles.system_admin"),
                      className:
                        "bg-purple-100 text-purple-700 border-purple-200",
                    },
                    CLINIC_ADMIN: {
                      label: t("roles.clinic_admin"),
                      className: "bg-green-100 text-green-700 border-green-200",
                    },
                  };
                  const config = roleConfig[role] ?? {
                    label: role,
                    className: "bg-muted text-muted-foreground",
                  };
                  return (
                    <Badge
                      key={role}
                      variant="outline"
                      className={config.className}
                    >
                      {config.label}
                    </Badge>
                  );
                })}
              </div>
            )}
          </div>
        </header>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <Card className="shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
            <CardHeader>
              <CardTitle>{t("avatar_section_title")}</CardTitle>
              <CardDescription>
                {t("avatar_section_description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="relative shrink-0">
                  <Avatar size="lg" className="shrink-0">
                    <AvatarImage
                      src={currentAvatarUrl ?? undefined}
                      alt={t("avatar_alt")}
                    />
                    <AvatarFallback>
                      {getInitials(profile.full_name)}
                    </AvatarFallback>
                  </Avatar>

                  {isUploadingAvatar && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                      <Loader2
                        className="h-5 w-5 animate-spin text-white"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={
                        isUploadingAvatar || updateProfileMutation.isPending
                      }
                      className="h-10 px-4 text-sm font-medium"
                      style={{
                        borderColor: PETCARE_PRIMARY,
                        color: PETCARE_PRIMARY,
                      }}
                      onMouseEnter={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.backgroundColor =
                            PETCARE_PRIMARY;
                          e.currentTarget.style.color = "white";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.backgroundColor = "transparent";
                          e.currentTarget.style.color = PETCARE_PRIMARY;
                        }
                      }}
                    >
                      <Upload className="h-4 w-4 mr-2" aria-hidden="true" />
                      {isUploadingAvatar
                        ? t("avatar_uploading")
                        : t("avatar_change")}
                    </Button>
                    <p className="text-sm text-muted-foreground">
                      {t("avatar_hint")}
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={
                      isUploadingAvatar || updateProfileMutation.isPending
                    }
                    aria-label={t("avatar_change")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
            <CardHeader>
              <CardTitle>{t("personal_information")}</CardTitle>
              <CardDescription>
                {t("personal_info_description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name" className="text-sm font-semibold">
                    {t("full_name")}
                    <span className="text-destructive ml-1" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <Input
                    id="full_name"
                    type="text"
                    placeholder={t("full_name_placeholder")}
                    autoComplete="name"
                    {...register("full_name")}
                    disabled={
                      updateProfileMutation.isPending || isUploadingAvatar
                    }
                  />
                  <ErrorInput
                    inputError={translateFieldError(errors.full_name, t)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-semibold">
                    {t("email")}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    readOnly
                    className="bg-muted/50 cursor-not-allowed"
                    aria-describedby="email-readonly-hint"
                  />
                  <p
                    id="email-readonly-hint"
                    className="text-xs text-muted-foreground"
                  >
                    {t("email_readonly_hint")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-sm font-semibold">
                    {t("phone")}
                    <span className="text-destructive ml-1" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder={t("phone_placeholder")}
                    autoComplete="tel"
                    {...register("phone")}
                    disabled={
                      updateProfileMutation.isPending || isUploadingAvatar
                    }
                  />
                  <ErrorInput
                    inputError={translateFieldError(errors.phone, t)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="role" className="text-sm font-semibold">
                    {t("role")}
                  </Label>
                  <Input
                    id="role"
                    type="text"
                    value={
                      profile.roles
                        ?.map((role) => {
                          const roleKey: Record<string, string> = {
                            CUSTOMER: "customer",
                            ADMIN: "system_admin",
                            CLINIC_ADMIN: "clinic_admin",
                          };

                          return roleKey[role]
                            ? t(`roles.${roleKey[role]}`)
                            : role;
                        })
                        .join(", ") || t("not_available")
                    }
                    readOnly
                    className="bg-muted/50 cursor-not-allowed"
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={updateProfileMutation.isPending || isUploadingAvatar}
                className="h-10 px-6"
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={updateProfileMutation.isPending || isUploadingAvatar}
                className="h-10 px-4 text-sm font-medium whitespace-nowrap"
                style={{ backgroundColor: PETCARE_PRIMARY }}
                onMouseEnter={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor =
                      PETCARE_PRIMARY_HOVER;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!e.currentTarget.disabled) {
                    e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
                  }
                }}
              >
                {updateProfileMutation.isPending ? (
                  <>
                    <Loader2
                      className="h-4 w-4 mr-2 animate-spin"
                      aria-hidden="true"
                    />
                    {t("saving")}
                  </>
                ) : (
                  t("save_changes")
                )}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>
    </div>
  );

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      toast.add({
        type: "error",
        description: t("avatar_invalid_type"),
        priority: "high",
      });
      event.target.value = "";
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.add({
        type: "error",
        description: t("avatar_max_size", { size: "5MB" }),
        priority: "high",
      });
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setAvatarPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    setIsUploadingAvatar(true);
    imageUploadMutation.mutate(
      { file, purpose: "AVATAR" as MediaPurpose },
      {
        onSuccess: (response) => {
          const uploadedUrl = response.data.data.url;
          setValue("avatar_url", uploadedUrl);
          setAvatarPreview(uploadedUrl);
          setIsUploadingAvatar(false);
          toast.add({
            type: "success",
            description: t("avatar_upload_success"),
            priority: "high",
          });
        },
        onError: () => {
          setIsUploadingAvatar(false);
          setAvatarPreview(null);
          setValue("avatar_url", profile?.avatar_url ?? "");
          event.target.value = "";
        },
      }
    );
  }

  function onSubmit(data: UpdateProfileFormValues) {
    updateProfileMutation.mutate(data, {
      onSuccess: () => {
        toast.add({
          type: "success",
          description: t("update_success"),
          priority: "high",
        });
        router.push("/profile");
      },
    });
  }
}

function UpdateProfileSkeleton() {
  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="h-8 w-48 animate-pulse rounded bg-muted mb-6" />
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="h-10 w-64 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-80 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-6 w-32 animate-pulse rounded bg-muted self-end" />
          </div>
        </header>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="h-6 w-40 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="h-24 w-24 animate-pulse rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-3">
                  <div className="h-10 w-40 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-64 animate-pulse rounded bg-muted" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-6 w-40 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
            </CardHeader>
            <CardContent className="pt-0 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                  <div className="h-11 animate-pulse rounded bg-muted" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-11 animate-pulse rounded bg-muted" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-11 animate-pulse rounded bg-muted" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                  <div className="h-11 animate-pulse rounded bg-muted" />
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <div className="flex justify-end gap-3">
                <div className="h-10 w-24 animate-pulse rounded bg-muted" />
                <div className="h-10 w-32 animate-pulse rounded bg-muted" />
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
