"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

import useRole from "../hooks/use-roles";
import {
  RoleUpdateSchema,
  type RoleUpdateFormValues,
} from "../schemas/role.schemas";
import type { Role } from "../types/role.types";

interface UpdateRoleDialogProps {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UpdateRoleDialog({
  role,
  open,
  onOpenChange,
}: UpdateRoleDialogProps) {
  const t = useTranslations("roles");
  const { useRoleUpdate } = useRole();
  const updateMutation = useRoleUpdate();

  const form = useForm<RoleUpdateFormValues>({
    resolver: zodResolver(RoleUpdateSchema),
    defaultValues: { description: "" },
  });

  const { register, handleSubmit, formState } = form;
  const { errors, isSubmitting } = formState;
  const isPending = updateMutation.isPending;

  useEffect(() => {
    if (open && role) {
      form.reset({ description: role.description ?? "" });
    } else if (!open) {
      form.reset({ description: "" });
    }
  }, [open, role, form]);

  async function onSubmit(values: RoleUpdateFormValues) {
    if (!role) return;

    try {
      await updateMutation.mutateAsync({ id: role.id, payload: values });
      toast.add({
        type: "success",
        title: t("dialog.success_title"),
        description: t("dialog.success_description"),
        priority: "high",
      });
      onOpenChange(false);
    } catch {
      // Keep the dialog open and preserve the form state on failure.
      toast.add({
        type: "error",
        title: t("dialog.error_title"),
        description: t("dialog.error_description"),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-xl sm:p-6">
        <DialogHeader>
          <DialogTitle>{t("dialog.title")}</DialogTitle>
          <DialogDescription>{t("dialog.description")}</DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6"
        >
          <Field>
            <FieldLabel>{t("fields.description")}</FieldLabel>
            <FieldContent>
              <Input
                {...register("description")}
                placeholder={t("fields.description_placeholder")}
                disabled={isPending}
              />
            </FieldContent>
            <FieldError
              errors={errors.description ? [errors.description] : []}
            />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-[#853653]/30 text-[#853653] hover:bg-[#F7E6EB] hover:text-[#853653] dark:border-[#C47794]/40 dark:text-[#C47794] dark:hover:bg-[#853653]/20 dark:hover:text-[#F7E6EB]"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              {t("buttons.cancel")}
            </Button>

            <Button
              type="submit"
              className="bg-[#853653] text-white hover:bg-[#702B46] dark:bg-[#C47794] dark:text-[#291F2B] dark:hover:bg-[#D18AA5]"
              disabled={isPending || isSubmitting}
            >
              {isPending ? t("buttons.saving") : t("buttons.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
