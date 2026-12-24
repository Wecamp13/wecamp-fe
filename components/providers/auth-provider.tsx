"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

import { useAuthStore } from "@/stores/use-auth-store";
import { getSessionVersion, restoreSession } from "@/api/auth-session";

export default function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    let mounted = true;
    const version = getSessionVersion();

    restoreSession().finally(() => {
      if (!mounted) return;
      // A login/logout may have started while this restore was in flight.
      if (getSessionVersion() !== version) return;
      const { status } = useAuthStore.getState();
      if (status === "loading") {
        useAuthStore.getState().setUnauthenticated();
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  return <>{children}</>;
}
