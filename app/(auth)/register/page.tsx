"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuthStore } from "@/stores/use-auth-store";
import { AuthLoadingFallback } from "@/components/auth/auth-loading-fallback";
import { resolvePostLoginPath } from "@/features/auth/utils/get-redirect-path";

import RegisterPage from "@/features/auth/components/RegisterPage";

export default function Register() {
  const status = useAuthStore((state) => state.status);
  const roles = useAuthStore((state) => state.roles);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (status !== "authenticated") return;
    router.replace(resolvePostLoginPath(roles, searchParams.get("next")));
  }, [status, roles, router, searchParams]);

  if (status === "loading" || status === "authenticated") {
    return <AuthLoadingFallback />;
  }

  return <RegisterPage />;
}
