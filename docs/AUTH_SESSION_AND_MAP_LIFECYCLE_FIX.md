# Auth Session and Map Lifecycle Fix

## Root cause of authentication/session issue
Server-side role checks used `redirect("/404")`, which throws `NEXT_REDIRECT`; under Instant/Partial Prefetching this surfaced as a validation error. Replaced with `notFound()` for authorization failures.

## Root cause of Leaflet issue
`ClientMapView` remounted the `MapContainer` by incrementing `mapKey` in a mount effect, causing duplicate Leaflet instances and "container reused" errors. Removed the remount logic and stable keys.

## Files changed
- `lib/auth-server.ts`
- `features/clinics/components/clinic-register/ClientMapView.tsx`

## Tests executed
- `npx tsc --noEmit` passed.
- `npx eslint` on changed files passed.

## Remaining risks
- Full auth lifecycle not deeply modified; existing versioning guards remain.
