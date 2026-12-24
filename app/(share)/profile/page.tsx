import { ServerPageGuard } from "@/components/auth/server-page-guard";
import ProfileViewPage from "@/features/profile/components/ProfileViewPage";

export default function Profile() {
  return (
    <ServerPageGuard>
      <ProfileViewPage />
    </ServerPageGuard>
  );
}
