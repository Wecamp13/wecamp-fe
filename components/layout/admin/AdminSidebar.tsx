"use client";

import {
  Bell,
  CalendarDays,
  ClipboardList,
  Hospital,
  LayoutDashboard,
  PawPrint,
  Pill,
  ShieldCheck,
  Syringe,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { useAuthStore } from "@/stores/use-auth-store";

import type { DashboardNavItem } from "../DashboardSidebar";
import { DashboardSidebar } from "../DashboardSidebar";

export function AdminSidebar() {
  const t = useTranslations("index");
  const user = useAuthStore((s) => s.user);

  const navMain: DashboardNavItem[] = [
    {
      title: t("sidebar.dashboard"),
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: t("sidebar.user_management"),
      href: "#",
      icon: Users,
      items: [
        { title: t("sidebar.users"), href: "/admin/users", icon: Users },
        { title: t("sidebar.roles"), href: "/admin/roles", icon: ShieldCheck },
      ],
    },
    {
      title: t("sidebar.clinics"),
      href: "/admin/clinics",
      icon: Hospital,
    },
    {
      title: t("sidebar.pets"),
      href: "/admin/pets",
      icon: PawPrint,
    },
    {
      title: t("sidebar.clinical_management"),
      href: "#",
      icon: CalendarDays,
      items: [
        {
          title: t("sidebar.appointments"),
          href: "/admin/appointments",
          icon: CalendarDays,
        },
        {
          title: t("sidebar.medical_records"),
          href: "/admin/medical-records",
          icon: ClipboardList,
        },
        {
          title: t("sidebar.prescriptions"),
          href: "/admin/prescriptions",
          icon: Pill,
        },
        {
          title: t("sidebar.vaccinations"),
          href: "/admin/vaccinations",
          icon: Syringe,
        },
      ],
    },
    {
      title: t("sidebar.notifications"),
      href: "/admin/notifications",
      icon: Bell,
    },
  ];

  return (
    <DashboardSidebar
      navMain={navMain}
      homeHref="/admin/dashboard"
      portalLabel={t("sidebar.admin_panel")}
      user={{
        name: user?.full_name ?? null,
        email: user?.email ?? null,
      }}
    />
  );
}
