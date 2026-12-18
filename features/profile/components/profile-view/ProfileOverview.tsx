"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import { Card, CardContent, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

import { UserProfile } from "../../types/profile-user.types";
import { getInitials, getRoleBadge } from "./utils/profile-view.utils";

const PETCARE_PRIMARY = "#8B3657";

interface ProfileOverviewProps {
  profile: UserProfile;
}

export default function ProfileOverview({ profile }: ProfileOverviewProps) {
  const t = useTranslations("profile");
  const router = useRouter();

  return (
    <Card className="w-full shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
      <CardContent className="pt-2">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <Avatar size="lg" className="shrink-0">
            <AvatarImage
              src={profile.avatar_url ?? undefined}
              alt={t("avatar_alt")}
            />
            <AvatarFallback>{getInitials(profile.full_name)}</AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-foreground truncate">
                {profile.full_name}
              </h2>

              {profile.roles?.map((role) => {
                const badge = getRoleBadge(role, t);

                return (
                  <Badge
                    key={role}
                    variant="outline"
                    className={badge.className}
                  >
                    {badge.label}
                  </Badge>
                );
              })}
            </div>

            <p className="mt-1 text-sm text-muted-foreground truncate">
              {profile.email}
            </p>
          </div>

          <CardAction>
            <Button
              onClick={() => router.push("/profile/edit")}
              variant="outline"
              className="h-10 px-4 text-sm font-medium whitespace-nowrap"
              style={{
                borderColor: PETCARE_PRIMARY,
                color: PETCARE_PRIMARY,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
                e.currentTarget.style.color = "white";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.color = PETCARE_PRIMARY;
              }}
            >
              {t("edit_profile")}
            </Button>
          </CardAction>
        </div>
      </CardContent>
    </Card>
  );
}
