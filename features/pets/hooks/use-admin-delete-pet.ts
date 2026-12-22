import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { toast } from "@/components/ui/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePet } from "../api/pet.api";

type Target = { id: string; name: string; owner?: { full_name: string } | null };

function deleteError(error: Error | null) {
  if (!error) return;
  const status = error instanceof ApiError ? error.statusCode : undefined;
  switch (status) {
    case 400: return "admin.deleteInvalid";
    case 401: return "create.expired";
    case 403: return "delete.denied";
    case 404: return "admin.detailsMissing";
    default: return !status || status >= 500 ? "admin.deleteUnconfirmed" : "delete.failed";
  }
}

export function useAdminDeletePet(userId: string, onDeleted?: () => void) {
  const t = useTranslations("pets");
  const [target, setTarget] = useState<Target | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const client = useQueryClient();
  const list = { queryKey: ["pets", "admin", userId, "list"] };
  const deletion = useMutation({
    mutationFn: deletePet,
    retry: false,
    onSuccess: async (_, petId) => {
      const detail = { queryKey: ["pets", "admin", userId, "detail", petId], exact: true };
      await Promise.all([client.cancelQueries(list), client.cancelQueries(detail)]);
      // Mounted details are removed when their route unmounts (gcTime: 0).
      client.removeQueries({ ...detail, type: "inactive" });
      void client.invalidateQueries(list);
    },
  });

  function open(pet: Target, button: HTMLButtonElement) {
    deletion.reset();
    trigger.current = button;
    setTarget(pet);
  }

  async function confirm() {
    if (!target) return;
    await deletion.mutateAsync(target.id, {
      onSuccess: () => {
        toast.add({ type: "success", title: t("delete.success", { name: target.name }) });
        trigger.current = null;
        setTarget(null);
        onDeleted?.();
      },
    }).catch(() => {
      // Keep the target visible and display the mutation error in the dialog.
    });
  }

  const error = deleteError(deletion.error);
  const name = target?.name ?? "";
  const owner = target?.owner?.full_name;
  return {
    open,
    isSuccess: deletion.isSuccess,
    dialog: {
      name,
      description: t("admin.deleteDescription", { name }),
      ownerLabel: owner ? t("admin.deleteOwner", { name: owner }) : undefined,
      open: !!target,
      busy: deletion.isPending || deletion.isSuccess,
      error: error && t(error),
      cannotConfirm: !!error && error !== "delete.failed",
      onConfirm: confirm,
      onClose: () => setTarget(null),
      returnFocus: () => trigger.current?.isConnected ? trigger.current : null,
    },
  };
}
