"use client";

import { useTranslations } from "next-intl";

import useUserProfile from "../hooks/use-user-profile";
import ProfileSkeleton from "./profile-view/ProfileSkeleton";
import ProfileError from "./profile-view/ProfileError";
import ProfileOverview from "./profile-view/ProfileOverview";
import ProfilePersonalInfo from "./profile-view/ProfilePersonalInfo";
import ProfileSecurity from "./profile-view/ProfileSecurity";
import ProfileLogout from "./profile-view/ProfileLogout";

export default function ProfileViewPage() {
  const t = useTranslations("profile");

  const { useGetProfile } = useUserProfile();

  const { data: profile, isLoading, isError, refetch } = useGetProfile();

  if (isLoading) {
    return <ProfileSkeleton />;
  }

  if (isError || !profile) {
    return <ProfileError onRetry={refetch} />;
  }

  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="text-xl font-bold text-primary sm:text-2xl">{t("title")}</h1>

          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </header>

        <div className="space-y-6">
          <ProfileOverview profile={profile} />

          <ProfilePersonalInfo profile={profile} />

          <ProfileSecurity />

          <ProfileLogout />
        </div>
      </div>
    </div>
  );
}
