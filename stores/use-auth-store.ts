import { create } from "zustand";
import type { UserProfile, UserRole } from "@/features/profile/types/profile-user.types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthStore {
  user: UserProfile | null;
  roles: UserRole[];
  status: AuthStatus;

  setSession: (user: UserProfile, roles: UserRole[]) => void;
  setLoading: () => void;
  setAuthenticated: (user: UserProfile, roles: UserRole[]) => void;
  setUnauthenticated: () => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  roles: [],
  status: "loading",

  setSession: (user, roles) =>
    set({ user, roles, status: "authenticated" }),

  setLoading: () => set({ status: "loading" }),

  setAuthenticated: (user, roles) =>
    set({ user, roles, status: "authenticated" }),

  setUnauthenticated: () =>
    set({ user: null, roles: [], status: "unauthenticated" }),

  clearAuth: () =>
    set({ user: null, roles: [], status: "unauthenticated" }),
}));
