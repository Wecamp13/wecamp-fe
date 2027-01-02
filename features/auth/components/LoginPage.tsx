"use client";

import Link from "next/link";
import LoginForm from "./LoginForm";
import { PawPrint } from "lucide-react";

const PETCARE_PRIMARY = "#853653";

const BACKGROUND_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/666a4396f64a621de2d5e7da/3ca5ccab-0552-4359-ba03-cd6ae424f91f/1210-WyndhamVet_Banner-Homepage-Double.png?format=1500w";

export default function LoginPage() {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      {/* bg */}
      <div
        aria-hidden
        className="absolute -inset-4 -z-10 bg-cover bg-center blur-[6px]"
        style={{ backgroundImage: `url(${BACKGROUND_IMAGE})` }}
      />

      {/* overlay */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background: `linear-gradient(
            to bottom,
            ${PETCARE_PRIMARY}e6 0%,
            ${PETCARE_PRIMARY}99 40%,
            ${PETCARE_PRIMARY}b3 100%
          )`,
        }}
      />

      {/* header */}
      <header className="w-full">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-1.5 text-xl font-bold tracking-tight sm:text-2xl"
            aria-label="PetCare - Home"
          >
            <PawPrint
              aria-hidden="true"
              className="size-5 text-white sm:size-6"
            />
            <span className="text-[#f7f0f3]">Pet</span>
            <span className="-ml-1.5 text-[#f3c6d5]">Care</span>
          </Link>
        </div>
      </header>

      {/* content */}
      <main className="flex flex-1 items-center justify-center px-4 py-4">
        <div className="w-full max-w-[400px] bg-card p-6 rounded-sm shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
          <LoginForm redirectOnSuccess={false} />
        </div>
      </main>

      {/* footer */}
      <footer className="px-4 pb-3 text-center text-xs text-white/80">
        © {new Date().getFullYear()} PetCare. All rights reserved.
      </footer>
    </div>
  );
}
