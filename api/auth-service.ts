import Cookies from "js-cookie";
import { clearAdminPetSearch } from "@/lib/admin-pet-search-session";
import { vaccinationSearch } from "@/features/vaccinations/utils/vaccination-search-session";

function getRoles(): string[] {
  const token = Cookies.get("accessToken");
  const payloadSegment = token?.split(".")[1];

  if (!payloadSegment) {
    return [];
  }

  try {
    const base64 = payloadSegment
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(payloadSegment.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(base64), (character) =>
      character.charCodeAt(0),
    );
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("roles" in payload) ||
      !Array.isArray(payload.roles)
    ) {
      return [];
    }

    return payload.roles.filter(
      (role: unknown): role is string => typeof role === "string",
    );
  } catch {
    return [];
  }
}

export const AuthService = {
  getAccessToken: () => Cookies.get("accessToken"),
  getRefreshToken: () => Cookies.get("refreshToken"),
  getRoles,
  hasAnyRole: (roles: readonly string[]) =>
    roles.some((role) => getRoles().includes(role)),
  saveTokens: (accessToken: string, refreshToken: string) => {
    Cookies.set("accessToken", accessToken);
    Cookies.set("refreshToken", refreshToken);
  },
  clearTokens: () => {
    clearAdminPetSearch();
    vaccinationSearch.clear();
    Cookies.remove("accessToken");
    Cookies.remove("refreshToken");
  },
};
