import { Card, CardHeader, CardContent } from "@/components/ui/card";

export default function ProfileSkeleton() {
  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-muted" />
        </header>

        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="h-12 w-12 animate-pulse rounded-full bg-muted shrink-0" />

                <div className="flex-1 min-w-0 space-y-3">
                  <div className="h-6 w-48 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-64 animate-pulse rounded bg-muted" />
                  <div className="h-6 w-32 animate-pulse rounded bg-muted" />
                </div>

                <div className="h-10 w-32 animate-pulse rounded bg-muted" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-6 w-40 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-5 w-5 animate-pulse rounded bg-muted shrink-0" />

                    <div className="flex-1 space-y-1">
                      <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                      <div className="h-4 w-48 animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-6 w-40 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
            </CardHeader>

            <CardContent className="pt-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="h-4 w-64 animate-pulse rounded bg-muted" />
                <div className="h-10 w-40 animate-pulse rounded bg-muted" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="h-6 w-40 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-4 w-56 animate-pulse rounded bg-muted" />
            </CardHeader>

            <CardContent className="pt-0">
              <div className="h-10 w-40 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
