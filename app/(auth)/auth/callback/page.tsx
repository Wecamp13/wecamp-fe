"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { AuthService } from "@/api/auth-service";
import type { UserRole } from "@/features/profile/types/profile-user.types";

const VALID_ROLES: UserRole[] = ["ADMIN", "CLINIC_ADMIN", "CUSTOMER"];

type OAuthHashParams = {
  access_token?: string;
  refresh_token?: string;
  roles?: string;
};

function parseHashParams(hash: string): OAuthHashParams {
  const params: OAuthHashParams = {};

  if (!hash) return params;

  const query = hash.startsWith("#") ? hash.slice(1) : hash;

  for (const pair of query.split("&")) {
    const separatorIndex = pair.indexOf("=");

    if (separatorIndex === -1) continue;

    const key = pair.slice(0, separatorIndex);
    const value = pair.slice(separatorIndex + 1);

    if (key) {
      params[key as keyof OAuthHashParams] = value;
    }
  }

  return params;
}

function parseRoles(value: string): string[] {
  return value.split(",").map((role) => role.trim()).filter(Boolean);
}

function isValidRole(role: string): role is UserRole {
  return VALID_ROLES.includes(role as UserRole);
}

export default function AuthCallback() {
  const t = useTranslations("auth_login");
  const router = useRouter();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const { access_token, refresh_token, roles: rolesRaw } = parseHashParams(
      window.location.hash,
    );

    const isMissing =
      !access_token || !refresh_token || !rolesRaw;

    if (isMissing) {
      window.history.replaceState(null, "", "/login?error=oauth_failed");
      router.replace("/login?error=oauth_failed");
      return;
    }

    const roles = parseRoles(rolesRaw);

    if (roles.length === 0 || !roles.every(isValidRole)) {
      window.history.replaceState(null, "", "/login?error=oauth_failed");
      router.replace("/login?error=oauth_failed");
      return;
    }

    AuthService.saveTokens(access_token, refresh_token);

    window.history.replaceState(null, "", window.location.pathname);

    router.replace("/");
  }, [router]);

  return (
    <div className="flex min-h-dvh items-center justify-center">
      <p className="text-sm text-muted-foreground">{t("callback_loading")}</p>
    </div>
  );
}