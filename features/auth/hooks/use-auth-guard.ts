"use client";

import { useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

import { useAuthStore } from "@/stores/use-auth-store";
import { buildLoginRedirectUrl } from "@/features/auth/utils/get-redirect-path";
import type { UserRole } from "@/features/profile/types/profile-user.types";

export function useAuthGuard(requiredRoles?: ReadonlyArray<UserRole>) {
  const status = useAuthStore((state) => state.status);
  const roles = useAuthStore((state) => state.roles);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.replace(
        buildLoginRedirectUrl(pathname, searchParams.toString()),
      );
      return;
    }

    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !requiredRoles.some((role) => roles.includes(role))
    ) {
      router.replace("/404");
      return;
    }
  }, [status, roles, requiredRoles, router, pathname, searchParams]);
}
