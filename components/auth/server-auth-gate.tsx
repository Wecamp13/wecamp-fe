import { Suspense, type ReactNode } from "react";

import { protectServerRoute } from "@/lib/auth-server";
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { AuthLoadingFallback } from "./auth-loading-fallback";

type ServerAuthGateProps = {
  requiredRoles?: ReadonlyArray<UserRole>;
  fallback?: ReactNode;
  children: ReactNode;
};

async function AuthenticatedContent({
  requiredRoles,
  children,
}: {
  requiredRoles?: ReadonlyArray<UserRole>;
  children: ReactNode;
}) {
  await protectServerRoute(requiredRoles);
  return <>{children}</>;
}

// Keeps request-time session/profile verification behind a Suspense boundary so
// protected layouts have a static shell while auth is resolved per request.
// Children are not rendered until protectServerRoute completes.
export function ServerAuthGate({
  requiredRoles,
  fallback,
  children,
}: ServerAuthGateProps) {
  return (
    <Suspense fallback={fallback ?? <AuthLoadingFallback />}>
      <AuthenticatedContent requiredRoles={requiredRoles}>
        {children}
      </AuthenticatedContent>
    </Suspense>
  );
}
