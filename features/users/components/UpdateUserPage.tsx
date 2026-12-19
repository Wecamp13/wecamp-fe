"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

import useUser from "../hooks/use-user";
import UpdateUserForm from "./UpdateUserForm";

export default function UpdateUserPage() {
  const t = useTranslations("users");
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const { useUserDetail } = useUser();
  const { data, isLoading, isError, refetch } = useUserDetail(id ?? "");

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("update.back")}
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#853653] dark:text-[#F7E6EB] sm:text-2xl">
              {t("update.title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("update.description")}
            </p>
          </div>
        </div>
      </div>

      {!id ? (
        <div className="rounded-lg border border-[#8F7D88]/40 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1c1f26]">
          <div className="flex flex-col items-center justify-center gap-2 text-[#8F7D88] dark:text-gray-400">
            <span className="text-sm">{t("update.not_found")}</span>
          </div>
        </div>
      ) : isLoading ? (
        <div className="rounded-lg border border-[#8F7D88]/40 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1c1f26]">
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-[#8F7D88] dark:text-gray-400">
            <Loader2
              className="h-6 w-6 animate-spin"
              aria-hidden="true"
            />
            <span className="text-sm">{t("update.loading")}</span>
          </div>
        </div>
      ) : isError || !data ? (
        <div className="rounded-lg border border-[#8F7D88]/40 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1c1f26]">
          <div className="flex flex-col items-center justify-center gap-3 text-[#8F7D88] dark:text-gray-400">
            <span className="text-sm">{t("update.error")}</span>
            <Button type="button" onClick={() => refetch()}>
              {t("update.retry")}
            </Button>
          </div>
        </div>
      ) : (
        <UpdateUserForm user={data} />
      )}
    </div>
  );
}