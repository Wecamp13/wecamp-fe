"use client";

import { useRef, useState } from "react";
import {
  useForm,
  Controller,
  useWatch,
  type FieldError,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Upload, User as UserIcon } from "lucide-react";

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
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
} from "@/components/ui/combobox";

import useUser from "../hooks/use-user";
import useRole from "@/features/roles/hooks/use-roles";
import useMedia from "@/features/media/hooks/use-media";
import { MediaPurpose } from "@/features/media/types/media.types";
import { getInitials } from "@/features/profile/components/profile-view/utils/profile-view.utils";
import { updateUserSchema } from "../schemas/user.schemas";
import type { UpdateUserFormValues } from "../schemas/user.schemas";
import type { User } from "../types/user.types";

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

interface UpdateUserFormProps {
  user: User;
}

function buildUpdatePayload(
  data: UpdateUserFormValues,
  original: User
): UpdateUserFormValues {
  const payload: UpdateUserFormValues = {};

  if (data.full_name !== original.full_name) {
    payload.full_name = data.full_name;
  }

  if (data.email !== original.email) {
    payload.email = data.email;
  }

  if (data.phone !== original.phone) {
    payload.phone = data.phone;
  }

  if (data.password) {
    payload.password = data.password;
  }

  if ((data.avatar_url ?? "") !== (original.avatar_url ?? "")) {
    payload.avatar_url = data.avatar_url ?? undefined;
  }

  const originalRoleIds = original.roles
    .map((role) => role.id)
    .sort()
    .join("\u0000");
  const nextRoleIds = (data.role_ids ?? []).slice().sort().join("\u0000");

  if (nextRoleIds !== originalRoleIds) {
    payload.role_ids = data.role_ids ?? [];
  }

  return payload;
}

export default function UpdateUserForm({ user }: UpdateUserFormProps) {
  const t = useTranslations("users");
  const router = useRouter();

  const { useUserUpdate } = useUser();
  const { mutate: updateUser, isPending: isUpdating } = useUserUpdate();
  const { useImageUpload } = useMedia();

  const { useRoleList } = useRole();
  const { data: rolesData, isLoading: isRolesLoading } = useRoleList({
    page: 1,
    limit: 100,
    sort_by: "created_at",
    sort_order: "DESC",
  });

  const roles = rolesData?.items ?? [];

  const imageUploadMutation = useImageUpload();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    user.avatar_url
  );
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    mode: "onChange",
    defaultValues: {
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      avatar_url: user.avatar_url ?? undefined,
      role_ids: user.roles.map((role) => role.id),
      password: undefined,
    },
  });

  const [showPassword, setShowPassword] = useState(false);

  const fullName = useWatch({ control, name: "full_name" });

  const isBusy = isUpdating || isSubmitting || isUploadingAvatar;

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      toast.add({
        type: "error",
        description: t("update.fields.avatar_url.invalid_type"),
        priority: "high",
      });
      event.target.value = "";
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.add({
        type: "error",
        description: t("update.fields.avatar_url.max_size", { size: "5MB" }),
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
          setFileInputKey((key) => key + 1);
          toast.add({
            type: "success",
            description: t("update.fields.avatar_url.upload_success"),
            priority: "high",
          });
        },
        onError: () => {
          setIsUploadingAvatar(false);
          setAvatarPreview(user.avatar_url);
          setValue("avatar_url", user.avatar_url ?? undefined);
          event.target.value = "";
        },
      }
    );
  }

  const onSubmit = (data: UpdateUserFormValues) => {
    const payload = buildUpdatePayload(data, user);

    if (Object.keys(payload).length === 0) {
      toast.add({
        type: "info",
        description: t("update.no_changes"),
        priority: "high",
      });
      return;
    }

    updateUser(
      { id: user.id, payload },
      {
        onSuccess: () => {
          toast.add({
            type: "success",
            description: t("update.success"),
            priority: "high",
          });
          router.push("/admin/users");
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("update.title")}</CardTitle>
          <CardDescription>{t("update.description")}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0 space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* full name */}
            <div className="space-y-1.5">
              <Label htmlFor="full_name" className="text-sm font-semibold">
                {t("update.fields.full_name.label")}
              </Label>
              <Input
                id="full_name"
                type="text"
                placeholder={t("update.fields.full_name.placeholder")}
                autoComplete="name"
                disabled={isBusy}
                {...register("full_name")}
              />
              <ErrorInput
                inputError={translateFieldError(errors.full_name, t)}
              />
            </div>

            {/* email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-semibold">
                {t("update.fields.email.label")}
              </Label>
              <Input
                id="email"
                type="email"
                placeholder={t("update.fields.email.placeholder")}
                autoComplete="email"
                disabled={isBusy}
                {...register("email")}
              />
              <ErrorInput
                inputError={translateFieldError(errors.email, t)}
              />
            </div>

            {/* password (optional) */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-semibold">
                {t("update.fields.password.label")}
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("update.fields.password.placeholder")}
                  autoComplete="new-password"
                  className="pr-11"
                  disabled={isBusy}
                  {...register("password", {
                    setValueAs: (value) => (value === "" ? undefined : value),
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isBusy}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:pointer-events-none"
                  aria-label={
                    showPassword
                      ? t("update.fields.password.hide")
                      : t("update.fields.password.show")
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("update.fields.password.helper")}
              </p>
              <ErrorInput
                inputError={translateFieldError(errors.password, t)}
              />
            </div>

            {/* phone */}
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-sm font-semibold">
                {t("update.fields.phone.label")}
              </Label>
              <Input
                id="phone"
                type="text"
                placeholder={t("update.fields.phone.placeholder")}
                autoComplete="tel"
                disabled={isBusy}
                {...register("phone")}
              />
              <ErrorInput
                inputError={translateFieldError(errors.phone, t)}
              />
            </div>

            {/* avatar upload */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-sm font-semibold">
                {t("update.fields.avatar_url.label")}
              </Label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="relative shrink-0">
                  <Avatar size="lg" className="shrink-0">
                    <AvatarImage
                      src={avatarPreview ?? undefined}
                      alt={t("update.fields.avatar_url.avatar_alt")}
                    />
                    <AvatarFallback>
                      {fullName ? (
                        getInitials(fullName)
                      ) : (
                        <UserIcon className="h-6 w-6" aria-hidden="true" />
                      )}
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
                      disabled={isBusy}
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
                        ? t("update.fields.avatar_url.uploading")
                        : t("update.fields.avatar_url.upload")}
                    </Button>
                    <p className="text-sm text-muted-foreground">
                      {t("update.fields.avatar_url.helper")}
                    </p>
                  </div>
                  <input
                    key={fileInputKey}
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={isBusy}
                    aria-label={t("update.fields.avatar_url.upload")}
                  />
                </div>
              </div>
            </div>

            {/* roles */}
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="roles" className="text-sm font-semibold">
                {t("update.fields.roles.label")}
              </Label>
              <Controller
                control={control}
                name="role_ids"
                render={({ field: { value, onChange } }) => {
                  const selectedRoles = roles.filter((role) =>
                    (value ?? []).includes(role.id)
                  );
                  return (
                    <>
                      <Combobox
                        multiple
                        value={value ?? []}
                        onValueChange={(next) => onChange(next)}
                        disabled={
                          isBusy || isRolesLoading || roles.length === 0
                        }
                      >
                        <ComboboxInput
                          className="h-11"
                          placeholder={
                            isRolesLoading
                              ? t("update.fields.roles.loading")
                              : roles.length === 0
                              ? t("update.fields.roles.empty")
                              : t("update.fields.roles.placeholder")
                          }
                        />
                        <ComboboxContent>
                          <ComboboxList>
                            {roles.map((role) => (
                              <ComboboxItem
                                key={role.id}
                                value={role.id}
                                className="h-8"
                              >
                                {t(`roles.${role.name.toLowerCase()}`)}
                              </ComboboxItem>
                            ))}
                          </ComboboxList>
                        </ComboboxContent>
                      </Combobox>
                      {selectedRoles.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {selectedRoles.map((role) => (
                            <Badge
                              key={role.id}
                              variant="outline"
                              className="p-4"
                            >
                              {t(`roles.${role.name.toLowerCase()}`)}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {t("update.fields.roles.helper")}
                      </p>
                      {!isRolesLoading && errors.role_ids && (
                        <ErrorInput
                          inputError={translateFieldError(
                            errors.role_ids as FieldError,
                            t
                          )}
                        />
                      )}
                    </>
                  );
                }}
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-3 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admin/users")}
            disabled={isBusy}
            className="h-10 px-6"
          >
            {t("update.buttons.cancel")}
          </Button>
          <Button
            type="submit"
            disabled={isBusy}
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
            {isBusy ? (
              <>
                <Loader2
                  className="h-4 w-4 mr-2 animate-spin"
                  aria-hidden="true"
                />
                {t("update.buttons.saving")}
              </>
            ) : (
              t("update.buttons.save")
            )}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
