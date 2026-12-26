// "use client";

// import { useCallback } from "react";
// import Link from "next/link";
// import { usePathname, useRouter } from "next/navigation";
// import { useTranslations } from "next-intl";
// import {
//   Building2,
//   ChevronsUpDown,
//   LayoutDashboard,
//   LogOut,
//   Settings,
//   Store,
//   User,
// } from "lucide-react";

// import { AuthService } from "@/api/auth-service";
// import { clearAuthSession } from "@/api/auth-session";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// import { Button } from "@/components/ui/button";
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuLabel,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
// import { Skeleton } from "@/components/ui/skeleton";
// import useAuth from "@/features/auth/hooks/use-auth";
// import type { LogoutFormValues } from "@/features/auth/schemas/auth.schemas";
// import type { UserRole } from "@/features/profile/types/profile-user.types";
// import { availablePortals, getCurrentPortal } from "@/lib/portal";
// import { useAuthStore } from "@/stores/use-auth-store";

// function getInitials(name: string): string {
//   return (
//     name
//       .split(" ")
//       .filter(Boolean)
//       .map((part) => part[0])
//       .join("")
//       .toUpperCase()
//       .slice(0, 2) || "?"
//   );
// }

// export function AccountDropdown() {
//   const router = useRouter();
//   const pathname = usePathname();
//   const ta = useTranslations("auth_menu");
//   const tp = useTranslations();

//   const user = useAuthStore((state) => state.user);
//   const roles = useAuthStore((state) => state.roles);
//   const status = useAuthStore((state) => state.status);

//   const { useAuthLogout } = useAuth();
//   const { mutate: logout, isPending: isLoggingOut } = useAuthLogout();

//   const handleLogout = useCallback(() => {
//     const refreshToken = AuthService.getRefreshToken();
//     if (!refreshToken) {
//       clearAuthSession();
//       router.replace("/login");
//       return;
//     }

//     logout({ refresh_token: refreshToken } as LogoutFormValues, {
//       onSuccess: () => {
//         clearAuthSession();
//         router.replace("/login");
//       },
//       onError: () => {
//         clearAuthSession();
//         router.replace("/login");
//       },
//     });
//   }, [logout, router]);

//   if (status === "loading") {
//     return <Skeleton className="h-9 w-36" />;
//   }

//   if (status !== "authenticated" || !user) {
//     return null;
//   }

//   const displayName = user.full_name || ta("account");
//   const initials = getInitials(displayName);
//   const roleLabels = [
//     roles.includes("ADMIN") ? ta("role_admin") : null,
//     roles.includes("CLINIC_ADMIN") ? ta("role_clinic_admin") : null,
//     roles.includes("CUSTOMER") ? ta("role_customer") : null,
//   ].filter((label): label is string => Boolean(label));

//   const portals = availablePortals(roles as readonly UserRole[]);
//   const currentPortalKey = getCurrentPortal(pathname);

//   return (
//     <DropdownMenu>
//       <DropdownMenuTrigger
//         render={
//           <Button
//             type="button"
//             variant="ghost"
//             className="h-10 gap-2 px-1.5 sm:pr-3"
//             aria-label={ta("account_menu")}
//           >
//             <Avatar size="sm" className="size-7">
//               {user.avatar_url ? (
//                 <AvatarImage src={user.avatar_url} alt="" />
//               ) : null}

//               <AvatarFallback className="bg-muted text-xs font-semibold">
//                 {initials}
//               </AvatarFallback>
//             </Avatar>

//             <span className="hidden max-w-36 truncate text-sm font-semibold sm:inline">
//               {displayName}
//             </span>

//             <ChevronsUpDown className="hidden size-4 text-muted-foreground sm:inline" />
//           </Button>
//         }
//       />

//       <DropdownMenuContent side="bottom" align="end" className="w-64 min-w-64">
//         <DropdownMenuLabel className="space-y-1 px-2 py-2">
//           <span className="block truncate text-sm font-semibold text-foreground">
//             {displayName}
//           </span>

//           {user.email ? (
//             <span className="block truncate text-xs font-normal text-muted-foreground">
//               {user.email}
//             </span>
//           ) : null}

//           {roleLabels.length > 0 ? (
//             <span className="flex flex-wrap gap-1 pt-1">
//               {roleLabels.map((label) => (
//                 <span
//                   key={label}
//                   className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
//                 >
//                   {label}
//                 </span>
//               ))}
//             </span>
//           ) : null}
//         </DropdownMenuLabel>

//         <DropdownMenuSeparator />

//         <DropdownMenuLabel>{tp("portal.switch")}</DropdownMenuLabel>
//         {portals.map((p) => {
//           const Icon =
//             p.key === "admin"
//               ? LayoutDashboard
//               : p.key === "clinic_admin"
//               ? Building2
//               : Store;
//           const isCurrent = p.key === currentPortalKey;

//           return (
//             <DropdownMenuItem
//               key={p.key}
//               disabled={isCurrent}
//               onClick={() => router.push(p.destination)}
//             >
//               <Icon className="h-4 w-4" />
//               {tp(p.labelKey)}
//               {isCurrent ? (
//                 <span className="ml-auto text-xs text-muted-foreground">
//                   {tp("portal.current")}
//                 </span>
//               ) : null}
//             </DropdownMenuItem>
//           );
//         })}

//         <DropdownMenuSeparator />

//         <DropdownMenuItem render={<Link href="/profile" />}>
//           <User className="h-4 w-4" />
//           {tp("portal.profile")}
//         </DropdownMenuItem>

//         <DropdownMenuItem render={<Link href="/profile/change-password" />}>
//           <Settings className="h-4 w-4" />
//           {tp("portal.change_password")}
//         </DropdownMenuItem>

//         <DropdownMenuSeparator />

//         <DropdownMenuItem
//           variant="destructive"
//           disabled={isLoggingOut}
//           onClick={() => handleLogout()}
//         >
//           <LogOut className="h-4 w-4" />
//           {tp("portal.logout")}
//         </DropdownMenuItem>
//       </DropdownMenuContent>
//     </DropdownMenu>
//   );
// }

"use client";

import { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Building2,
  ChevronsUpDown,
  LayoutDashboard,
  LogOut,
  Settings,
  Store,
  User,
} from "lucide-react";

import { AuthService } from "@/api/auth-service";
import { clearAuthSession } from "@/api/auth-session";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import useAuth from "@/features/auth/hooks/use-auth";
import type { LogoutFormValues } from "@/features/auth/schemas/auth.schemas";
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { availablePortals, getCurrentPortal } from "@/lib/portal";
import { useAuthStore } from "@/stores/use-auth-store";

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

export function AccountDropdown() {
  const router = useRouter();
  const pathname = usePathname();
  const ta = useTranslations("auth_menu");
  const tp = useTranslations();

  const user = useAuthStore((state) => state.user);
  const roles = useAuthStore((state) => state.roles);
  const status = useAuthStore((state) => state.status);

  const { useAuthLogout } = useAuth();
  const { mutate: logout, isPending: isLoggingOut } = useAuthLogout();

  const handleLogout = useCallback(() => {
    const refreshToken = AuthService.getRefreshToken();

    if (!refreshToken) {
      clearAuthSession();
      router.replace("/login");
      return;
    }

    logout({ refresh_token: refreshToken } as LogoutFormValues, {
      onSuccess: () => {
        clearAuthSession();
        router.replace("/login");
      },
      onError: () => {
        clearAuthSession();
        router.replace("/login");
      },
    });
  }, [logout, router]);

  if (status === "loading") {
    return <Skeleton className="h-9 w-36" />;
  }

  if (status !== "authenticated" || !user) {
    return null;
  }

  const displayName = user.full_name || ta("account");
  const initials = getInitials(displayName);

  const roleLabels = [
    roles.includes("ADMIN") ? ta("role_admin") : null,
    roles.includes("CLINIC_ADMIN") ? ta("role_clinic_admin") : null,
    roles.includes("CUSTOMER") ? ta("role_customer") : null,
  ].filter((label): label is string => Boolean(label));

  const portals = availablePortals(roles as readonly UserRole[]);
  const currentPortalKey = getCurrentPortal(pathname);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            className="h-10 gap-2 px-1.5 sm:pr-3"
            aria-label={ta("account_menu")}
          >
            <Avatar size="sm" className="size-7">
              {user.avatar_url ? (
                <AvatarImage src={user.avatar_url} alt="" />
              ) : null}

              <AvatarFallback className="bg-muted text-xs font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <span className="hidden max-w-36 truncate text-sm font-semibold sm:inline">
              {displayName}
            </span>

            <ChevronsUpDown className="hidden size-4 text-muted-foreground sm:inline" />
          </Button>
        }
      />

      <DropdownMenuContent side="bottom" align="end" className="w-64 min-w-64">
        <DropdownMenuLabel className="space-y-1 px-2 py-2">
          <span className="block truncate text-sm font-semibold text-foreground">
            {displayName}
          </span>

          {user.email ? (
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {user.email}
            </span>
          ) : null}

          {roleLabels.length > 0 ? (
            <span className="flex flex-wrap gap-1 pt-1">
              {roleLabels.map((label) => (
                <span
                  key={label}
                  className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  {label}
                </span>
              ))}
            </span>
          ) : null}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuLabel className="px-2 py-2">
          {tp("portal.switch")}
        </DropdownMenuLabel>

        {portals.map((p) => {
          const Icon =
            p.key === "admin"
              ? LayoutDashboard
              : p.key === "clinic_admin"
              ? Building2
              : Store;

          const isCurrent = p.key === currentPortalKey;

          return (
            <DropdownMenuItem
              key={p.key}
              disabled={isCurrent}
              className="min-h-10 gap-3 px-3 py-2.5"
              onClick={() => router.push(p.destination)}
            >
              <Icon className="size-4 shrink-0" />

              <span>{tp(p.labelKey)}</span>

              {isCurrent ? (
                <span className="ml-auto text-xs text-muted-foreground">
                  {tp("portal.current")}
                </span>
              ) : null}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={<Link href="/profile" />}
          className="min-h-10 gap-3 px-3 py-2.5"
        >
          <User className="size-4 shrink-0" />
          {tp("portal.profile")}
        </DropdownMenuItem>

        <DropdownMenuItem
          render={<Link href="/profile/change-password" />}
          className="min-h-10 gap-3 px-3 py-2.5"
        >
          <Settings className="size-4 shrink-0" />
          {tp("portal.change_password")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isLoggingOut}
          className="min-h-10 gap-3 px-3 py-2.5"
          onClick={handleLogout}
        >
          <LogOut className="size-4 shrink-0" />
          {tp("portal.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
