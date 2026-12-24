"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { PawPrint } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/stores/use-auth-store";
import { isUserRole } from "@/features/auth/utils/get-redirect-path";

const linkClass =
  "transition-colors hover:text-primary-foreground hover:underline underline-offset-4";

const unavailableClass = "text-primary-foreground/70";

export function PublicFooter() {
  const t = useTranslations("public_footer");
  const tc = useTranslations("common");
  const tSidebar = useTranslations("index.sidebar");

  const status = useAuthStore((state) => state.status);
  const roles = useAuthStore((state) => state.roles);

  const validRoles = roles.filter((role) => isUserRole(role));
  const isCustomer = validRoles.includes("CUSTOMER");
  const isAdmin = validRoles.includes("ADMIN");
  const hasValidRoles = validRoles.length > 0;

  const isLoading = status === "loading";
  const isAuthenticated = status === "authenticated";
  const canRegisterClinic = isAuthenticated && isCustomer && !isAdmin;

  return (
    <footer className="bg-primary text-primary-foreground/85">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 md:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xl font-bold tracking-tight text-primary-foreground"
              aria-label="PetCare - Home"
            >
              <PawPrint aria-hidden="true" className="size-5 shrink-0" />
              <span>Pet</span>
              <span className="-ml-1.5 text-secondary dark:text-secondary-foreground">
                Care
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-primary-foreground/85">
              {t("description")}
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-semibold text-primary-foreground">
              {t("explore")}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/clinics" className={linkClass}>
                  {t("nav_clinics")}
                </Link>
              </li>
              <li>
                <span className={unavailableClass}>{t("nav_services")}</span>
              </li>
              {canRegisterClinic ? (
                <li>
                  <Link href="/clinic-register" className={linkClass}>
                    {t("nav_register_clinic")}
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-sm font-semibold text-primary-foreground">
              {t("support")}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <span className={unavailableClass}>{t("help_center")}</span>
              </li>
              <li>
                <span className={unavailableClass}>{t("contact_us")}</span>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-sm font-semibold text-primary-foreground">
              {t("account")}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {isLoading ? (
                <>
                  <li aria-hidden="true">
                    <Skeleton className="h-4 w-24 bg-primary-foreground/20" />
                  </li>
                  <li aria-hidden="true">
                    <Skeleton className="h-4 w-20 bg-primary-foreground/20" />
                  </li>
                </>
              ) : isAuthenticated ? (
                <>
                  {isCustomer ? (
                    <li>
                      <Link href="/customer/pets" className={linkClass}>
                        {t("nav_my_pets")}
                      </Link>
                    </li>
                  ) : null}

                  {hasValidRoles ? (
                    <li>
                      <Link href="/profile" className={linkClass}>
                        {tSidebar("profile")}
                      </Link>
                    </li>
                  ) : null}
                </>
              ) : (
                <>
                  <li>
                    <Link href="/login" className={linkClass}>
                      {tc("nav.login")}
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className={linkClass}>
                      {tc("nav.register")}
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-4 border-t border-primary-foreground/20 pt-6 text-center md:flex-row md:justify-between md:text-left">
          <p className="text-xs text-primary-foreground/75">
            {tc("footer.copyright", { year: new Date().getFullYear() })}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs">
            <span className={unavailableClass}>
              {t("terms_of_service")}
            </span>
            <span className={unavailableClass}>{t("privacy_policy")}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default PublicFooter;
