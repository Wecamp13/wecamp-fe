"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PawPrint, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { AccountDropdown } from "@/components/layout/shared/AccountDropdown";
import { LanguageSwitcher } from "@/components/layout/shared/LanguageSwitcher";
import { ThemeToggle } from "@/components/layout/shared/ThemeToggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import {
  getHeaderNavItems,
  hasCustomerRole,
  isNavItemActive,
  type HeaderVariant,
} from "@/lib/header-navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/use-auth-store";

interface PublicHeaderProps {
  showGuestActions?: boolean;
  variant?: HeaderVariant;
}

const desktopNavLinkClass =
  "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const mobileNavLinkClass =
  "flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

export function PublicHeader({
  showGuestActions = true,
  variant = "public",
}: PublicHeaderProps) {
  const tc = useTranslations("common");
  const t = useTranslations();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const status = useAuthStore((state) => state.status);
  const roles = useAuthStore((state) => state.roles);

  const isCustomer = status === "authenticated" && hasCustomerRole(roles);
  const navItems = getHeaderNavItems({ variant, isCustomer });
  const showGuestAuth =
    variant === "public" && status === "unauthenticated" && showGuestActions;
  // const brandHref = variant === "customer" ? "/customer/pets" : "/";
  const brandHref = "/";

  return (
    <header className="sticky top-0 z-40 border-b bg-background shadow-sm">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-2 sm:gap-4 sm:px-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          {navItems.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              className="size-9 text-muted-foreground hover:text-foreground md:hidden"
              aria-label={tc("nav.open_menu")}
              title={tc("nav.open_menu")}
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-4" aria-hidden="true" />
            </Button>
          ) : null}

          <Link
            href={brandHref}
            className="flex shrink-0 items-center gap-1.5 text-xl font-bold tracking-tight sm:text-2xl"
            aria-label={`PetCare - ${tc("nav.home")}`}
          >
            <PawPrint
              aria-hidden="true"
              className="size-5 text-primary sm:size-6"
            />
            <span className="text-foreground">Pet</span>
            <span className="-ml-1.5 text-primary">Care</span>
          </Link>

          <nav
            aria-label={tc("nav.primary")}
            className="hidden items-center gap-0.5 md:flex"
          >
            {navItems.map((item) => {
              const isActive = isNavItemActive(pathname, item.href);

              return (
                <Link
                  key={`${item.key}-${item.href}`}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    desktopNavLinkClass,
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <NotificationBell compact />
          <ThemeToggle compact />
          <LanguageSwitcher compact />

          <span
            aria-hidden="true"
            className="mx-0.5 hidden h-5 w-px bg-border sm:block"
          />

          {showGuestAuth ? (
            <div className="flex items-center gap-1 sm:gap-1.5">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "h-8 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"
                )}
              >
                {t("auth_login.title")}
              </Link>

              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "h-8 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"
                )}
              >
                {tc("nav.register")}
              </Link>
            </div>
          ) : (
            <AccountDropdown />
          )}
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[85vw] gap-0 p-0"
        >
          <SheetHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3">
            <SheetTitle className="text-sm font-semibold">
              {tc("nav.menu")}
            </SheetTitle>

            <SheetClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={tc("nav.close_menu")}
                  title={tc("nav.close_menu")}
                />
              }
            >
              <X className="size-4" aria-hidden="true" />
            </SheetClose>
          </SheetHeader>

          <nav
            aria-label={tc("nav.primary")}
            className="flex flex-col gap-0.5 p-2"
          >
            {navItems.map((item) => {
              const isActive = isNavItemActive(pathname, item.href);

              return (
                <Link
                  key={`mobile-${item.key}-${item.href}`}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    mobileNavLinkClass,
                    isActive
                      ? "bg-muted text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
