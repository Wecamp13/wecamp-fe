"use client";

import { useState } from "react";
import {
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
  Command,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  PawPrint,
  Settings,
  Settings2,
  Star,
  Stethoscope,
  Users,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

import type { LucideIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import useAuth from "@/features/auth/hooks/use-auth";
import { AuthService } from "@/api/auth-service";
import { clearAuthSession } from "@/api/auth-session";

// ============================================================
// Types
// ============================================================

type NavSubItem = {
  title: string;
  href: string;
  icon?: LucideIcon;
};

type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  items?: NavSubItem[];
};

// ============================================================
// Navigation Data
// ============================================================

const CLINIC_SERVICES_HREF =
  "/admin/clinics/10000000-0000-4000-8000-000000000001/services";

const navMain: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Playground",
    href: "/playground",
    icon: Home,
    items: [
      {
        title: "History",
        href: "/history",
        icon: History,
      },
      {
        title: "Starred",
        href: "/starred",
        icon: Star,
      },
    ],
  },
  {
    title: "Clinic Services",
    href: CLINIC_SERVICES_HREF,
    icon: Stethoscope,
  },
  {
    title: "Models",
    href: "/models",
    icon: Command,
  },
  {
    title: "Documentation",
    href: "/documentation",
    icon: BookOpen,
  },
  {
    title: "Users",
    href: "/users",
    icon: Users,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

// ============================================================
// User Data
// ============================================================

type SidebarUser = {
  name: string;
  email: string;
};

const defaultUser: SidebarUser = {
  name: "BonKP",
  email: "m@example.com",
};

// ============================================================
// Nav Collapsible Item
// ============================================================

function NavCollapsibleItem({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const isGroupActive =
    item.items?.some(
      (subItem) =>
        pathname === subItem.href || pathname.startsWith(`${subItem.href}/`)
    ) ?? false;

  const [isManuallyOpen, setIsManuallyOpen] = useState(false);

  const open = isGroupActive || isManuallyOpen;

  const handleToggle = () => {
    setIsManuallyOpen((prev) => !prev);
  };

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.title}
        isActive={isGroupActive}
        onClick={handleToggle}
      >
        <item.icon />

        <span>{item.title}</span>

        <ChevronRight
          className={cn(
            "ml-auto size-4 transition-transform duration-200",
            open && "rotate-90"
          )}
        />
      </SidebarMenuButton>

      {open && (
        <SidebarMenuSub>
          {item.items?.map((subItem) => {
            const SubIcon = subItem.icon;

            const isSubItemActive =
              pathname === subItem.href ||
              pathname.startsWith(`${subItem.href}/`);

            return (
              <SidebarMenuSubItem key={subItem.href}>
                <SidebarMenuSubButton
                  render={<Link href={subItem.href} />}
                  isActive={isSubItemActive}
                  onClick={handleNavigate}
                >
                  {SubIcon && <SubIcon />}

                  <span>{subItem.title}</span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

// ============================================================
// App Sidebar
// ============================================================

type AppSidebarProps = {
  user?: SidebarUser;
};

export function AppSidebar({ user = defaultUser }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const t = useTranslations("index");

  const pets = useTranslations("pets.admin");
  const profile = useProfileIdentity();
  const showPets = profile.isSuccess && profile.data.roles.includes("ADMIN");

  const { useAuthLogout } = useAuth();
  const { mutate: logout, isPending: isLoggingOut } = useAuthLogout();

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleLogout = () => {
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
          // Clear local authentication even if the logout API fails.
          clearAuthSession();
          router.replace("/login");
        },
      }
    );
  };

  return (
    <Sidebar variant="sidebar" collapsible="icon" className="border-r">
      {/* ======================================================
          Sidebar Header
      ====================================================== */}

      <SidebarHeader className="border-b">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="BonKP"
              render={<Link href="/dashboard" />}
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                <Command className="size-4" />
              </div>

              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">BonKP</span>

                <span className="truncate text-xs text-muted-foreground">
                  Dream big, work hard, stay focused
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* ======================================================
          Sidebar Content
      ====================================================== */}

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {showPets && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip={pets("title")}
                    render={<Link href="/admin/pets" />}
                    isActive={pathname === "/admin/pets" || pathname.startsWith("/admin/pets/")}
                    onClick={handleNavigate}
                  >
                    <PawPrint />
                    <span>{pets("title")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {navMain.map((item) => {
                if (item.items) {
                  return <NavCollapsibleItem key={item.href} item={item} />;
                }

                const isClinicServicesItem = item.href === CLINIC_SERVICES_HREF;
                const title = isClinicServicesItem
                  ? t("clinic_services")
                  : item.title;
                const isActive =
                  pathname === item.href ||
                  (isClinicServicesItem &&
                    pathname.startsWith(`${item.href}/`));

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      tooltip={title}
                      render={<Link href={item.href} />}
                      isActive={isActive}
                      onClick={handleNavigate}
                    >
                      <item.icon />

                      <span>{title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* ======================================================
          Sidebar Footer - User
      ====================================================== */}

      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton
                    size="lg"
                    tooltip={user.name}
                    className="hover:bg-sidebar-accent"
                  >
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                      {user.name.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">
                        {user.name}
                      </span>

                      <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </div>

                    <ChevronsUpDown className="ml-auto size-4" />
                  </SidebarMenuButton>
                }
              />

              <DropdownMenuContent
                side="top"
                align="start"
                className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
              >
                <DropdownMenuItem render={<Link href="/profile" />}>
                  <Settings2 />
                  Profile
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  variant="destructive"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                >
                  <LogOut />
                  {isLoggingOut ? t("logging_out") : t("logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
