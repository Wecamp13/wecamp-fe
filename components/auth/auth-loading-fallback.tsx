// "use client";

// export function AuthLoadingFallback() {
//   return (
//     <div className="flex min-h-dvh items-center justify-center">
//       <p className="text-sm text-muted-foreground">
//         Đang khôi phục phiên...
//       </p>
//     </div>
//   );
// }

"use client";

import { LoaderCircle, PawPrint } from "lucide-react";

export function AuthLoadingFallback() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6">
      <div className="flex flex-col items-center gap-6">
        {/* Brand icon */}
        <div className="relative flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <PawPrint className="size-8" strokeWidth={1.8} />

          <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-background">
            <LoaderCircle className="size-4 animate-spin text-primary" />
          </span>
        </div>

        {/* Loading text */}
        <div className="space-y-2 text-center">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Đang chuẩn bị không gian của bạn
          </h2>
          <p className="text-sm text-muted-foreground">
            Vui lòng chờ trong giây lát...
          </p>
        </div>

        {/* Loading indicator */}
        <div className="h-1 w-36 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}
