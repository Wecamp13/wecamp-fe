import { ServerPageGuard } from "@/components/auth/server-page-guard";
import ClinicRegisterPage from "@/features/clinics/components/clinic-register/ClinicRegisterPage";

export default function RegisterClinic() {
  return (
    <ServerPageGuard>
      <ClinicRegisterPage />
    </ServerPageGuard>
  );
}
