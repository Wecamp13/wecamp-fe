"use client";

import {
  Bell,
  CalendarDays,
  ClipboardList,
  Hospital,
  LayoutDashboard,
  Pill,
  Stethoscope,
  Syringe,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { useAuthStore } from "@/stores/use-auth-store";

import type { DashboardNavItem } from "../DashboardSidebar";
import { DashboardSidebar } from "../DashboardSidebar";

export function ClinicAdminSidebar() {
  const t = useTranslations("index");
  const user = useAuthStore((s) => s.user);

  const navMain: DashboardNavItem[] = [
    {
      title: t("sidebar.dashboard"),
      href: "/clinic-admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: t("sidebar.clinics"),
      href: "/clinic-admin/clinics",
      icon: Hospital,
    },
    {
      title: t("sidebar.appointments"),
      href: "/clinic-admin/appointments",
      icon: CalendarDays,
    },
    {
      title: t("sidebar.clinical_management"),
      href: "#",
      icon: ClipboardList,
      items: [
        {
          title: t("sidebar.medical_records"),
          href: "/clinic-admin/medical-records",
          icon: ClipboardList,
        },
        {
          title: t("sidebar.diagnoses"),
          href: "/clinic-admin/diagnoses",
          icon: Stethoscope,
        },
        {
          title: t("sidebar.prescriptions"),
          href: "/clinic-admin/prescriptions",
          icon: Pill,
        },
        {
          title: t("sidebar.vaccinations"),
          href: "/clinic-admin/vaccinations",
          icon: Syringe,
        },
      ],
    },
    {
      title: t("sidebar.notifications"),
      href: "/clinic-admin/notifications",
      icon: Bell,
    },
  ];

  return (
    <DashboardSidebar
      navMain={navMain}
      homeHref="/clinic-admin/dashboard"
      portalLabel={t("sidebar.clinic_admin_panel")}
      user={{
        name: user?.full_name ?? null,
        email: user?.email ?? null,
      }}
    />
  );
}
