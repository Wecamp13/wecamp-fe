"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import useUser from "@/features/users/hooks/use-user";
import type { User } from "@/features/users/types/user.types";
import { ApiError } from "@/lib/errors";

import { useAssignClinicAdmin } from "../../hooks/use-assign-clinic-admin";
import {
  assignClinicAdminSchema,
  type AssignClinicAdminFormValues,
} from "../../schemas/assign-clinic-admin.schema";
import type { Clinic } from "../../types/clinic.types";
import { initialsFor } from "./admin-clinic-admin-columns";

const USER_RESULT_LIMIT = 10;
const SEARCH_DELAY_MS = 300;

interface AssignClinicAdminDialogProps {
  open: boolean;
  clinic: Clinic;
  onOpenChange: (open: boolean) => void;
  onAssigned?: () => void;
}

function assignErrorKey(error: unknown) {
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
    case 409:
      return "alreadyAssigned";
    default:
      return "generic";
  }
}

function UserOption({ user }: { user: User }) {
  const t = useTranslations("clinics.admin.assignDialog");
  const roleT = useTranslations("users.roles");

  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-muted/50 has-data-checked:border-primary has-data-checked:bg-primary/5">
      <RadioGroupItem value={user.id} aria-label={user.full_name} />
      <Avatar className="size-10">
        {user.avatar_url ? (
          <AvatarImage src={user.avatar_url} alt="" />
        ) : (
          <AvatarFallback>{initialsFor(user.full_name)}</AvatarFallback>
        )}
      </Avatar>
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block font-semibold">{user.full_name}</span>
        <span className="block text-xs text-muted-foreground">
          {user.email}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-1">
          {user.roles.map((role) => {
            const key = role.name.toLowerCase();

            return (
              <Badge key={role.id} variant="secondary">
                {roleT.has(key) ? roleT(key) : role.name}
              </Badge>
            );
          })}
          {!user.is_active ? (
            <Badge variant="outline">{t("inactiveUser")}</Badge>
          ) : null}
        </span>
      </span>
    </label>
  );
}

function AssignClinicAdminForm({
  clinic,
  onPendingChange,
  onClose,
  onAssigned,
}: {
  clinic: Clinic;
  onPendingChange: (pending: boolean) => void;
  onClose: () => void;
  onAssigned?: () => void;
}) {
  const t = useTranslations("clinics.admin.assignDialog");
  const { useUserList } = useUser();
  const { mutateAsync: assignAdmin, isPending } = useAssignClinicAdmin();
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [search, setSearch] = useState({ full_name: "", email: "" });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [chosenUser, setChosenUser] = useState<User | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { control, handleSubmit, resetField } =
    useForm<AssignClinicAdminFormValues>({
      resolver: zodResolver(assignClinicAdminSchema),
      defaultValues: { user_id: "" },
    });

  const usersQuery = useUserList({
    page: 1,
    limit: USER_RESULT_LIMIT,
    sort_by: "full_name",
    sort_order: "ASC",
    ...(search.full_name ? { full_name: search.full_name } : {}),
    ...(search.email ? { email: search.email } : {}),
  });
  const users = usersQuery.data?.items ?? [];
  const total = usersQuery.data?.meta.total ?? 0;

  useEffect(() => {
    const full_name = nameInput.trim();
    const email = emailInput.trim();
    if (full_name === search.full_name && email === search.email) return;

    const timer = setTimeout(() => {
      setSearch({ full_name, email });
      // The chosen user may not be in the next results.
      resetField("user_id");
      setSubmitError(null);
    }, SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [nameInput, emailInput, search, resetField]);

  function onSubmit(values: AssignClinicAdminFormValues) {
    const user = users.find((item) => item.id === values.user_id);
    if (!user) return;

    setSubmitError(null);
    setChosenUser(user);
    setConfirmOpen(true);
  }

  async function handleConfirm() {
    if (!chosenUser) return;

    onPendingChange(true);

    try {
      const assigned = await assignAdmin({
        clinicId: clinic.id,
        payload: { user_id: chosenUser.id },
      });

      toast.add({
        type: "success",
        title: t("successTitle"),
        description: t("successDescription", {
          name: assigned.full_name,
          clinic: clinic.name,
        }),
        priority: "high",
      });

      onAssigned?.();
      onClose();
    } catch (error) {
      // Return to the user list so another user can be chosen. The Axios
      // interceptor already shows a toast for HTTP errors.
      setConfirmOpen(false);
      setSubmitError(t(`errors.${assignErrorKey(error)}`));
    } finally {
      onPendingChange(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="min-w-0 space-y-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="assign-admin-name">{t("searchName")}</FieldLabel>
          <div className="relative min-w-0">
            <Search
              className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="assign-admin-name"
              type="search"
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              placeholder={t("searchNamePlaceholder")}
              disabled={isPending}
              className="h-11 pl-9"
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor="assign-admin-email">
            {t("searchEmail")}
          </FieldLabel>
          <div className="relative min-w-0">
            <Search
              className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="assign-admin-email"
              type="search"
              value={emailInput}
              onChange={(event) => setEmailInput(event.target.value)}
              placeholder={t("searchEmailPlaceholder")}
              disabled={isPending}
              className="h-11 pl-9"
            />
          </div>
        </Field>
      </div>

      <Controller
        control={control}
        name="user_id"
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            {usersQuery.isPending ? (
              <p
                role="status"
                className="p-8 text-center text-muted-foreground"
              >
                {t("loadingUsers")}
              </p>
            ) : usersQuery.isError ? (
              <div className="rounded-lg border bg-card p-6 text-center">
                <p role="alert">{t("usersError")}</p>
                <Button
                  type="button"
                  className="mt-4 min-h-11"
                  onClick={() => void usersQuery.refetch()}
                >
                  {t("retry")}
                </Button>
              </div>
            ) : !users.length ? (
              <p
                role="status"
                className="rounded-lg border bg-card p-6 text-center"
              >
                {t("noUsers")}
              </p>
            ) : (
              <>
                <RadioGroup
                  aria-label={t("userLabel")}
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    setSubmitError(null);
                  }}
                  disabled={isPending}
                  className="max-h-72 overflow-y-auto p-0.5"
                >
                  {users.map((user) => (
                    <UserOption key={user.id} user={user} />
                  ))}
                </RadioGroup>
                {total > users.length ? (
                  <p className="text-xs text-muted-foreground">
                    {t("moreUsers", { shown: users.length, total })}
                  </p>
                ) : null}
              </>
            )}
            {fieldState.error ? (
              <FieldError>{t("userRequired")}</FieldError>
            ) : null}
          </div>
        )}
      />

      {submitError ? (
        <p role="alert" className="text-sm text-destructive">
          {submitError}
        </p>
      ) : null}

      <DialogFooter className="sm:-mx-6 sm:-mb-6">
        <Button
          type="button"
          variant="outline"
          className="h-11 min-h-11"
          onClick={onClose}
          disabled={isPending}
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          className="h-11 min-h-11"
          disabled={isPending || !users.length}
        >
          {t("assign")}
        </Button>
      </DialogFooter>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(next) => {
          if (!isPending) setConfirmOpen(next);
        }}
      >
        {/* Nested dialogs skip their backdrop unless it is forced. */}
        <AlertDialogPortal>
          <AlertDialogOverlay forceRender />
        </AlertDialogPortal>
        {/* minmax(0,1fr) keeps long names and emails inside the popup. */}
        <AlertDialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto">
          <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
            <AlertDialogTitle>{t("confirmDialog.title")}</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {t("confirmDialog.description", {
                name: chosenUser?.full_name ?? "",
                email: chosenUser?.email ?? "",
                clinic: clinic.name,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isPending}
              className="h-11 min-h-11"
            >
              {t("confirmDialog.back")}
            </AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="h-11 min-h-11"
              onClick={() => void handleConfirm()}
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  {t("pending")}
                </>
              ) : (
                t("confirmDialog.confirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

export function AssignClinicAdminDialog({
  open,
  clinic,
  onOpenChange,
  onAssigned,
}: AssignClinicAdminDialogProps) {
  const t = useTranslations("clinics.admin.assignDialog");
  const [isPending, setIsPending] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (isPending) return;
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl sm:p-6">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description", { name: clinic.name })}
          </DialogDescription>
        </DialogHeader>
        {/* Unmounts with the popup, so every opening starts empty. */}
        <AssignClinicAdminForm
          clinic={clinic}
          onPendingChange={setIsPending}
          onClose={() => onOpenChange(false)}
          onAssigned={onAssigned}
        />
      </DialogContent>
    </Dialog>
  );
}
