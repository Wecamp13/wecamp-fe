"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

import useRole from "@/features/roles/hooks/use-roles";
import CreateUserForm from "./CreateUserForm";
import ClinicAssignmentCard from "./ClinicAssignmentCard";
import type { User } from "../types/user.types";

const CLINIC_ADMIN_ROLE_NAME = "CLINIC_ADMIN";

export default function CreateUserPage() {
  const t = useTranslations("users");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [createdClinicAdmin, setCreatedClinicAdmin] = useState<User | null>(
    null
  );

  const { useRoleList } = useRole();
  const { data: rolesData } = useRoleList({
    page: 1,
    limit: 100,
    sort_by: "created_at",
    sort_order: "DESC",
  });

  const roles = rolesData?.items ?? [];
  const clinicAdminRole = roles.find(
    (role) => role.name === CLINIC_ADMIN_ROLE_NAME
  );
  const hasSelectedClinicAdmin =
    clinicAdminRole !== undefined &&
    selectedRoleIds.includes(clinicAdminRole.id);

  const handleRolesChange = (roleIds: string[]) => {
    setSelectedRoleIds(roleIds);
    setCreatedClinicAdmin(null);
  };

  const handleClinicAdminCreated = (user: User) => {
    setSelectedRoleIds([]);
    setCreatedClinicAdmin(user);
  };

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("create.back")}
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#853653] dark:text-[#F7E6EB] sm:text-2xl">
              {t("create.title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("create.description")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="col-span-12 md:col-span-7">
          <CreateUserForm
            onRolesChange={handleRolesChange}
            onClinicAdminCreated={handleClinicAdminCreated}
          />
        </div>
        <div className="col-span-12 md:col-span-5">
          <ClinicAssignmentCard
            hasSelectedRoles={selectedRoleIds.length > 0}
            hasSelectedClinicAdmin={hasSelectedClinicAdmin}
            createdClinicAdmin={createdClinicAdmin}
          />
        </div>
      </div>
    </div>
  );
}
