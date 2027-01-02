"use client";

import type { ReactNode } from "react";

import { useAuthGuard } from "@/features/auth/hooks/use-auth-guard";
import type { UserRole } from "@/features/profile/types/profile-user.types";

// Client-side defense-in-depth: never hides children (avoids hydration
// mismatches), but redirects to login or /404 when the client session is
// invalid or lacks the required role.
export function ClientAuthGuard({
  requiredRoles,
  children,
}: {
  requiredRoles?: ReadonlyArray<UserRole>;
  children: ReactNode;
}) {
  useAuthGuard(requiredRoles);
  return <>{children}</>;
}
