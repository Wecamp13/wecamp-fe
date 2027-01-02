import { Suspense, type ReactNode } from "react";

import { protectServerRoute } from "@/lib/auth-server";
import type { UserRole } from "@/features/profile/types/profile-user.types";

type ServerPageGuardProps = {
  requiredRoles?: ReadonlyArray<UserRole>;
  fallback?: ReactNode;
  children: ReactNode;
};

async function GuardedPageContent({
  requiredRoles,
  children,
}: {
  requiredRoles?: ReadonlyArray<UserRole>;
  children: ReactNode;
}) {
  await protectServerRoute(requiredRoles);
  return <>{children}</>;
}

// Page-level server authorization. It sits inside the page segment and inside
// its own Suspense boundary, so redirect() and notFound() are scoped to the
// page segment and are compatible with Next.js instant validation.
// Children are never rendered until the check completes.
export function ServerPageGuard({
  requiredRoles,
  fallback = null,
  children,
}: ServerPageGuardProps) {
  return (
    <Suspense fallback={fallback}>
      <GuardedPageContent requiredRoles={requiredRoles}>
        {children}
      </GuardedPageContent>
    </Suspense>
  );
}
