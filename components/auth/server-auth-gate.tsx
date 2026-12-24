import { Suspense, type ReactNode } from "react";

import { getServerAuthStatus } from "@/lib/auth-server";
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { AuthLoadingFallback } from "./auth-loading-fallback";

type ServerAuthGateProps = {
  requiredRoles?: ReadonlyArray<UserRole>;
  fallback?: ReactNode;
  // Renders protected chrome around the page content. The layout must not
  // redirect or call notFound() itself: doing so throws above the page segment
  // and breaks Next.js instant validation. When access is denied, the page is
  // rendered bare so its own ServerPageGuard can interrupt rendering inside a
  // Suspense boundary within the page segment.
  shell: (content: ReactNode) => ReactNode;
  children: ReactNode;
};

async function GateContent({
  requiredRoles,
  shell,
  children,
}: {
  requiredRoles?: ReadonlyArray<UserRole>;
  shell: (content: ReactNode) => ReactNode;
  children: ReactNode;
}) {
  const status = await getServerAuthStatus(requiredRoles);

  if (status === "unauthenticated" || status === "forbidden") {
    return <>{children}</>;
  }

  return <>{shell(children)}</>;
}

// Keeps request-time session/profile verification behind a Suspense boundary so
// protected layouts have a static shell while auth is resolved per request.
// Protected chrome is not rendered until protectServerRoute completes.
export function ServerAuthGate({
  requiredRoles,
  fallback,
  shell,
  children,
}: ServerAuthGateProps) {
  return (
    <Suspense fallback={fallback ?? <AuthLoadingFallback />}>
      <GateContent requiredRoles={requiredRoles} shell={shell}>
        {children}
      </GateContent>
    </Suspense>
  );
}
