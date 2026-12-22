"use client";

import ClinicRegisterIntro from "./ClinicRegisterIntro";
import ClinicRegisterForm from "./ClinicRegisterForm";

export default function ClinicRegisterPage() {
  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8 lg:gap-10">
          <ClinicRegisterIntro />

          <ClinicRegisterForm />
        </div>
      </div>
    </div>
  );
}
