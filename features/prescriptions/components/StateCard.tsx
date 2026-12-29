import type { ReactNode } from "react";
import { Inbox, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export function EmptyCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-border/40 bg-card p-6 text-center text-sm text-muted-foreground shadow-sm dark:border-border">
      <Inbox aria-hidden className="size-8 text-primary" />
      {children}
    </div>
  );
}

export function ErrorCard({
  message,
  retryLabel,
  isRetrying,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border/40 bg-card p-6 text-center text-sm text-muted-foreground shadow-sm dark:border-border">
      <TriangleAlert aria-hidden className="size-8 text-destructive" />
      <p role="alert">{message}</p>
      <Button
        type="button"
        className="h-11"
        disabled={isRetrying}
        onClick={onRetry}
      >
        {retryLabel}
      </Button>
    </div>
  );
}
