import { ServerPageGuard } from "@/components/auth/server-page-guard";
import ChangePasswordPage from "@/features/profile/components/ChangePasswordPage";

export default function ChangePasswordPageRoute() {
  return (
    <ServerPageGuard>
      <ChangePasswordPage />
    </ServerPageGuard>
  );
}
