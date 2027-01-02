"use client";

import { useCallback } from "react";
import { ChevronsUpDown, LogOut, Settings2, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { useAuthStore } from "@/stores/use-auth-store";
import useAuth from "@/features/auth/hooks/use-auth";
import { AuthService } from "@/api/auth-service";
import { clearAuthSession } from "@/api/auth-session";
import { useSidebar } from "@/components/ui/sidebar";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

export interface SidebarUserMenuProps {
  user?: {
    name?: string | null;
    email?: string | null;
  };
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}

export function SidebarUserMenu({ user: userProp }: SidebarUserMenuProps) {
  const { state } = useSidebar();
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const t = useTranslations("index");
  const router = useRouter();
  const { useAuthLogout } = useAuth();
  const { mutate: logout, isPending: isLoggingOut } = useAuthLogout();

  const isCollapsed = state === "collapsed";
  const isLoading = status === "loading" || !user;

  const displayName = userProp?.name ?? user?.full_name ?? t("sidebar.account");
  const email = userProp?.email ?? user?.email;
  const avatarUrl = user?.avatar_url;
  const initials = getInitials(displayName);

  const handleLogout = useCallback(() => {
    const refreshToken = AuthService.getRefreshToken();

    if (!refreshToken) {
      clearAuthSession();
      router.replace("/login");
      return;
    }

    logout(
      { refresh_token: refreshToken },
      {
        onSuccess: () => {
          clearAuthSession();
          router.replace("/login");
        },
        onError: () => {
          clearAuthSession();
          router.replace("/login");
        },
      }
    );
  }, [logout, router]);

  if (isLoading) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" className="text-white hover:bg-white/10">
            <Skeleton className="size-8 rounded-full" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                tooltip={isCollapsed ? undefined : displayName}
                className="text-white hover:bg-white/15 hover:text-white"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
                  <Avatar className="size-8">
                    {avatarUrl ? (
                      <AvatarImage
                        src={avatarUrl}
                        alt={t("sidebar.avatar_alt")}
                      />
                    ) : (
                      <AvatarFallback className="bg-white/15 text-white text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    )}
                  </Avatar>
                </div>

                {!isCollapsed && (
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold text-white">
                      {displayName}
                    </span>
                    <span className="truncate text-xs text-white/75">
                      {email}
                    </span>
                  </div>
                )}

                {!isCollapsed && (
                  <ChevronsUpDown
                    className="ml-auto size-4 text-white/75"
                    aria-hidden="true"
                  />
                )}
              </SidebarMenuButton>
            }
          />

          <DropdownMenuContent
            side="top"
            align="start"
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
          >
            {/* Account information */}
            <div className="space-y-1 px-2 py-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>

            <DropdownMenuSeparator />

            <DropdownMenuItem render={<Link href="/profile" />}>
              <User className="size-4" />
              {t("sidebar.profile")}
            </DropdownMenuItem>

            <DropdownMenuItem render={<Link href="/profile/change-password" />}>
              <Settings2 className="size-4" />
              {t("sidebar.change_password")}
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              variant="destructive"
              disabled={isLoggingOut}
              onClick={handleLogout}
            >
              <LogOut className="size-4" />
              {isLoggingOut ? t("logging_out") : t("sidebar.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
