import { ServerPageGuard } from "@/components/auth/server-page-guard";
import UpdateProfilePage from "@/features/profile/components/UpdateProfilePage";

export default function EditProfilePage() {
  return (
    <ServerPageGuard>
      <UpdateProfilePage />
    </ServerPageGuard>
  );
}
