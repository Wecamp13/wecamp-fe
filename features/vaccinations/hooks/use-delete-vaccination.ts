import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { deleteVaccination } from "../api/vaccination.api";
import type { Vaccination, VaccinationScope } from "../types/vaccination.types";

export function useDeleteVaccination(userId: string, scope: VaccinationScope, onDeleted?: (petId: string) => void) {
  const client = useQueryClient();
  const t = useTranslations("vaccinations");
  const [target, setTarget] = useState<Vaccination | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const locked = useRef(false);
  const mutation = useMutation({
    retry: false,
    mutationFn: (record: Vaccination) => deleteVaccination(record.id, scope),
    onSuccess: async (_, record) => {
      const detail = { queryKey: ["vaccinations", "detail", userId, scope, record.id], exact: true };
      const lists = { queryKey: ["vaccinations", "list", userId] };
      const history = { queryKey: ["pets", "vaccination-history", userId, record.pet.id] };
      await Promise.all([detail, lists, history].map(filter => client.cancelQueries(filter)));
      // The active detail query has gcTime: 0 and is discarded on navigation.
      client.removeQueries({ ...detail, type: "inactive" });
      void client.invalidateQueries(lists);
      void client.invalidateQueries(history);
    },
  });

  function open(record: Vaccination, button: HTMLButtonElement) {
    if (locked.current) return;
    mutation.reset();
    trigger.current = button;
    setTarget(record);
  }

  async function confirm() {
    if (!target || locked.current || mutation.isPending || mutation.isError) return;
    locked.current = true;
    try {
      await mutation.mutateAsync(target, {
        onSuccess: () => {
          trigger.current = null;
          setTarget(null);
          toast.add({ type: "success", title: t("delete.success", {
            vaccine: target.vaccine_name, pet: target.pet.name,
          }) });
          onDeleted?.(target.pet.id);
        },
      });
    } catch {
      // Keep the selected record visible until the user dismisses the error.
    } finally {
      locked.current = false;
    }
  }

  const status = mutation.error instanceof ApiError ? mutation.error.statusCode : 0;
  const messages: Record<number, string> = {
    400: t("delete.invalid"), 401: t("expired"), 403: t("delete.forbidden"), 404: t("details.notFound"),
  };
  return {
    open,
    isSuccess: mutation.isSuccess,
    dialog: {
      target,
      busy: mutation.isPending,
      error: mutation.isError ? messages[status] || t("delete.unconfirmed") : undefined,
      onConfirm: confirm,
      onClose: () => {
        if (!locked.current && !mutation.isPending) setTarget(null);
      },
      returnFocus: () => {
        const button = trigger.current;
        // The table may remount the row while the dialog is open.
        if (button?.isConnected) return button;
        return button?.id ? document.getElementById(button.id) : null;
      },
    },
  };
}
