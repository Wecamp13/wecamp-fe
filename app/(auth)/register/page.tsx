"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/use-auth-store";
import { AuthLoadingFallback } from "@/components/auth/auth-loading-fallback";
import { resolvePostLoginPath } from "@/features/auth/utils/get-redirect-path";

import RegisterPage from "@/features/auth/components/RegisterPage";

export default function Register() {
  const status = useAuthStore((state) => state.status);
  const roles = useAuthStore((state) => state.roles);
  const router = useRouter();

  useEffect(() => {
    if (status !== "authenticated") return;
    router.replace(resolvePostLoginPath(roles));
  }, [status, roles, router]);

  if (status === "loading" || status === "authenticated") {
    return <AuthLoadingFallback />;
  }

  return <RegisterPage />;
}
