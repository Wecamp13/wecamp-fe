"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function ClinicPublicSkeleton() {
  return (
    <div className="divide-y rounded-lg border bg-card">
      <span className="sr-only">Loading clinics…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="flex gap-4 items-start p-4 sm:gap-5 sm:p-6"
          aria-hidden
        >
          <div
            className="shrink-0 min-h-[154px] w-[145px] flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-secondary/60"
          >
            <Skeleton className="size-16 rounded-lg" />
          </div>
          <div className="min-w-0 flex flex-col">
            <Skeleton className="h-4 w-1/3 motion-reduce:animate-none" />
            <Skeleton className="mt-1.5 h-3.5 w-full motion-reduce:animate-none" />
            <Skeleton className="mt-3 h-4 w-full max-w-xs motion-reduce:animate-none" />
            <div className="mt-4 flex gap-2">
              {Array.from({ length: 3 }).map((_, chip) => (
                <Skeleton
                  key={chip}
                  className="h-6 w-20 rounded motion-reduce:animate-none"
                />
              ))}
            </div>
            <div className="mt-4 flex items-end gap-3">
              <div className="flex-1">
                <Skeleton className="h-3 w-16 motion-reduce:animate-none" />
                <Skeleton className="mt-1 h-5 w-24 motion-reduce:animate-none" />
              </div>
              <Skeleton className="h-9 w-20 rounded-lg motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
