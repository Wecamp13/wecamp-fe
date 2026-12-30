# CARTO Basemaps API Key Setup

The clinic maps use Leaflet with CARTO's Voyager raster basemap. The shared map view is:

- `features/clinics/components/clinic-register/ClientMapView.tsx`

The reusable location picker that wraps this map is:

- `features/clinics/components/clinic-register/ClinicLocationPicker.tsx`

The read-only map on the public clinic page (`/clinics/[id]`) is:

- `features/clinics/components/public/ClinicLocationMap.tsx`

The tile URL and marker settings are shared in `features/clinics/constants/clinic-map.ts`.

The location picker is used by `/clinic-register`, the admin create clinic form, and the admin edit clinic form. Users select a point on the map; latitude and longitude are filled automatically and shown as read-only values. The edit form prefills the map from the clinic's saved coordinates.

The tile URL is built from `NEXT_PUBLIC_CARTO_API_KEY` and passed to `<TileLayer>`:

```text
https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=YOUR_KEY
```

If the environment variable is missing, the map is not rendered and a configuration message is shown instead of requesting tiles without a key.

## Step 1: Obtain a CARTO API Key

1. Open <https://www.carto.com/basemaps/apikey/>.
2. Fill in the required information (including whether your use is commercial) and submit the request.
3. Check the email address you registered to receive your API key.
4. Add the key to the tile URL as the `key` query parameter.

### Why is an API key required?

CARTO Basemaps raster tiles are served from `basemaps.cartocdn.com`, outside the CARTO platform. Since 25 September 2026, CARTO no longer serves raster tiles without a valid key; requests without one show the `API KEY REQUIRED` notice instead of the basemap. The key lets CARTO identify usage, count tile requests against the free tier, and contact the key owner before limits are reached.

## Step 2: Configure the Environment Variable

Use this exact variable name:

```env
NEXT_PUBLIC_CARTO_API_KEY=your_carto_api_key
```

- Add your real key to `.env.local`:

  ```env
  NEXT_PUBLIC_CARTO_API_KEY=your_actual_key_here
  ```

- Never commit `.env.local` to the repository (it is already listed in `.gitignore`).
- `.env.example` must contain only a placeholder value, never a real key. It currently contains:

  ```env
  NEXT_PUBLIC_CARTO_API_KEY=your_carto_api_key
  ```

## Step 3: Use the API Key in Leaflet

`ClientMapView.tsx` reads the key from the environment variable and appends it to the CARTO tile URL:

```ts
const apiKey = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();
const tileUrl = apiKey
  ? `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(apiKey)}`
  : null;
```

If `tileUrl` is `null`, the component shows an unavailable-map message and does not create a `<TileLayer>`, so no invalid or keyless tile URL is requested. Do not hardcode the key in source code.

## Step 4: Run and Verify

1. Restart the frontend development server after changing environment variables:

   ```bash
   pnpm dev
   ```

2. Open the clinic registration page, the admin create clinic page, and an admin edit clinic page.
3. Confirm the `API KEY REQUIRED` watermark/notice no longer appears.
4. Confirm the map tiles load successfully. If tiles are cached, hard-refresh or open a private window.
5. Confirm existing map interactions still work:
   - Clicking the map selects a location.
   - The marker is displayed and can be dragged to update the location.
   - Latitude and longitude stay synchronized with the form fields.

## API Key Restrictions

CARTO supports restricting a key by website HTTP Referer in the [Basemaps dashboard](https://dashboard.basemaps.carto.com).

- **Local development:** Create a separate key for local development. A key that lists `localhost`, `127.0.0.1`, or `*.localhost` cannot also list public sites. Enter hostnames only, without `https://`, paths, or ports. IPv6 (`[::1]`) is not supported; use `localhost` or `127.0.0.1`.
- **`localhost` and `127.0.0.1`:** They are different hosts, so list each one you use in the same local development key. You do not need separate keys for each, but you do need a separate key from production.
- **Production:** After deployment, create or update a production key and add the frontend's production hostname(s). `www.example.com` and `example.com` are different hosts, so list both if both are used. `*.example.com` covers subdomains but not the apex domain. For preview deployments with changing hostnames, add a wildcard such as `*.your-project.vercel.app` or use a separate key.
- **Referer requirements:** Restricted keys require the browser to send a valid `Referer`. A `Referrer-Policy: no-referrer` or `same-origin` policy breaks Leaflet raster tile requests. The browser default works. Changes in the dashboard apply within seconds; hard-refresh to clear cached refused tiles.
- Requests from a host not listed on the key return `403` and show blank tiles (sometimes reported as a CORS error in the console).

## Important Notes

- **Keep attribution visible:** Every map must display `© OpenStreetMap contributors, © CARTO`. The current `TileLayer` includes links to the OpenStreetMap copyright page and CARTO attribution page. Do not remove or obscure it.
- **Client-side key:** `NEXT_PUBLIC_CARTO_API_KEY` is embedded in browser tile requests. Treat it as a public client-side identifier, not a private backend secret. Still restrict it by domain where supported and do not reuse one key across unrelated projects.
- **Current free-tier limits (as of 22 December 2026):** Requests are counted per calendar month (UTC) across all keys on the account, for both raster and vector basemaps.
  - **Non-commercial use** (personal projects, research, teaching, non-profits): free up to **5,000,000 requests/month**.
  - **Commercial use** (offered for a fee, generates revenue including advertising, or operated by/on behalf of a business): free up to **1,000,000 requests/month**.
  - Above the commercial free tier: **Basemaps Commercial** at US$500/month or US$5,000/year for up to **10,000,000 requests/month**, or **Basemaps Commercial Plus** at US$1,500/month or US$15,000/year for up to **50,000,000 requests/month**. CARTO platform customers have basemaps included under their plan.
- **Non-commercial vs commercial:** Register the key with the correct use type. Do not assume that deploying to production automatically qualifies as non-commercial. If the project's use changes, or a production deployment is operated by or for a business or generates revenue, it is commercial use and must follow the commercial limits. Contact `support-basemaps@carto.com` if your use classification changes.
- **Limit changes:** CARTO may update pricing and limits; check the official references below before relying on these figures.

## Official References

- CARTO Basemaps API Key: <https://www.carto.com/basemaps/apikey/>
- CARTO Basemaps Terms and Conditions: <https://www.carto.com/legal/basemap-terms/>
- CARTO Basemaps FAQ (watermark, pricing, website restrictions): <https://docs.carto.com/faqs/carto-basemaps>
- CARTO Basemaps overview and styles: <https://www.carto.com/basemaps/>
- CARTO attribution guidance: <https://carto.com/attribution/>
