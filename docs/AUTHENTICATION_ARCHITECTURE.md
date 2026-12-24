# Kiến trúc Xác thực & Phân quyền (Authentication & Authorization) — PetCare

Tài liệu này mô tả **triển khai thực tế** của hệ thống xác thực/xác thực trong ứng dụng
PetCare (Next.js App Router). Tài liệu được viết cho developer đang tìm hiểu xác thực
và phân quyền. Mọi đường dẫn, tên hàm và hành vi được mô tả đều khớp với mã hiện tại.

> Nguyên tắc xuyên suốt: **Backend là nơi duy nhất có thẩm quyền quyết định người dùng
> là ai và người đó được làm gì.** Frontend chỉ "hiểu biết" trạng thái để render/redirect
> cho đúng, không được dùng để kiểm soát an toàn.

---

## 1. Tổng quan kiến trúc

### 1.1 Các thành phần và trách nhiệm

| Thành phần | Vị trí | Trách nhiệm |
|---|---|---|
| Browser | — | Lưu token trong cookie (`accessToken`, `refreshToken`) do `js-cookie` ghi; giữ state UI |
| Next.js Proxy / Server Component | `lib/auth-server.ts`, `app/**/layout.tsx` | Kiểm tra session **trên server** trước khi render nội dung bảo vệ; redirect `/`login`/404` khi cần |
| Auth session module | `api/auth-session.ts` | Đọc cookie, khôi phục/refresh session, xác thực qua `/api/profile`, xóa session |
| Zustand Auth Store | `stores/use-auth-store.ts` | Nguồn state duy nhất: `user`, `roles`, `status` (`loading`\|`authenticated`\|`unauthenticated`) |
| AuthProvider | `components/providers/auth-provider.tsx` | Khởi tạo session khi app load (mount) |
| Client guards | `features/auth/hooks/use-auth-guard.ts`, `components/auth/client-auth-guard.tsx` | Defense-in-depth ở client: redirect khi chưa đăng nhập / thiếu role; loading fallback |
| Axios client | `api/axios-client.ts`, `api/auth-session.ts` | Gắn token, refresh single-flight khi 401, xóa session khi refresh thất bại |
| Backend auth API | (backend, `http://localhost:3001`) | `/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, `/api/auth/logout`, `/api/profile` |
| JWT + role guards | (backend) | Xác thực chữ ký JWT, kiểm tra role/ownership |

### 1.2 Sơ đồ kiến trúc

```mermaid
flowchart TD
    subgraph Browser["Browser (Client)"]
        Store[("Zustand Auth Store<br/>user, roles, status")]
        Provider[AuthProvider]
        Guard[Client Guard<br/>useAuthGuard / ClientAuthGuard]
        Axios[Axios Client]
        SessionMod[Auth Session Module<br/>api/auth-session]
        Cookies[("Cookies<br/>accessToken, refreshToken")]
    end

    subgraph Next["Next.js Server (App Router)"]
        ServerProtect[protectServerRoute<br/>lib/auth-server]
        Layouts[Route Layouts<br/>admin / clinic-admin / customer / share]
    end

    subgraph Backend["Backend API (localhost:3001)"]
        AuthEP["/api/auth/*<br/>login, register, refresh, logout"]
        ProfileEP["/api/profile<br/>current user + roles"]
        JWT["JWT Strategy + Role Guard"]
    end

    Provider --> SessionMod
    SessionMod -->|GET /api/profile| ProfileEP
    SessionMod --> Cookies
    Store --> Guard
    Guard -->|redirect /login, /404| Browser
    Layouts --> ServerProtect
    ServerProtect -->|verify| ProfileEP
    Axios -->|Bearer token| ProfileEP
    Axios -->|401 → refresh| AuthEP
    JWT --> ProfileEP
    Backend -.->|tokens / user| Cookies
```

---

## 2. Cấu trúc route và quyền truy cập

### 2.1 Ma trận truy cập

| Route group | Public | Đã đăng nhập | ADMIN | CLINIC_ADMIN | CUSTOMER |
|---|---|---|---|---|---|
| `(auth)` | Có | Đặc biệt (redirect ra landing nếu đã đăng nhập) | Redirect | Redirect | Redirect |
| `(index)` | Có | Có | Có | Có | Có |
| `(share)` | Không | Có (mọi role) | Có | Có | Có |
| `admin` | Không | ADMIN only | Có | Không (→/404) | Không (→/404) |
| `clinic-admin` | Không | CLINIC_ADMIN only | Không (→/404) | Có | Không (→/404) |
| `customer` | Không | CUSTOMER only | Không (→/404) | Không (→/404) | Có |

Đây là **quyền truy cập**, không phải ưu tiên landing page.

### 2.2 Giải thích

- **`(index)` là công khai kể cả với người đã đăng nhập.** Đây là các trang công khai
  (landing, danh sách phòng khám, chi tiết phòng khám). Người đã đăng nhập **không**
  bị tự động đưa về trang đích. `app/(index)/layout.tsx` **không** có guard.
- **`(share)` yêu cầu đăng nhập nhưng không giới hạn role** — trang dùng chung cho
  mọi role (profile, clinic-register). `app/(share)/layout.tsx` gọi
  `protectServerRoute()` (không truyền role) và `ClientAuthGuard` không giới hạn role.
- **`admin` / `clinic-admin` / `customer`** là các phân đoạn URL thật, mỗi group chỉ
  cho đúng 1 role (hoặc nhóm role), không suy ra từ ưu tiên.

> Lưu ý: `app/(share)/clinics` không còn tồn tại; danh sách phòng khám nằm ở
> `app/(index)/clinics` và là **công khai** (phù hợp chính sách). Không có route
> trùng lặp.

---

## 3. Hệ thống xác định user hiện tại là ai?

### 3.1 Lưu trữ token

Token được lưu trong **cookie** bằng `js-cookie` (`api/auth-service.ts`):

- `accessToken` — dùng để gọi API (ngắn hạn).
- `refreshToken` — dùng để lấy access token mới (dài hạn).

`AuthService` cung cấp: `getAccessToken`, `getRefreshToken`, `saveTokens`,
`clearTokens`, `getRoles` (giải mã JWT **chỉ để đọc claim**, không phải bằng chứng
xác thực), `hasAnyRole`.

### 3.2 Khôi phục session (restoreSession) — `api/auth-session.ts`

Khi reload, `AuthProvider` gọi `restoreSession()`:

1. Đọc `accessToken` + `refreshToken` từ cookie.
2. Nếu thiếu → set store `unauthenticated`.
3. Gọi `GET /api/profile` kèm `Bearer <accessToken>` (qua axios lõi, **không** đi
   qua interceptor để tránh vòng lặp refresh).
4. Nếu 200 → set store `authenticated` với `user` và `roles` lấy **từ backend**.
5. Nếu 401 (access token hết hạn) → gọi `refreshAccessToken()` (single-flight), sau
   đó gọi lại `/api/profile` với token mới.
6. Nếu refresh thất bại → `clearAuthSession()` + set `unauthenticated`.

`/api/profile` là endpoint hiện có (không invent `/auth/me`, `/users/me`,
`/profiles/me`). Đây là **xác thực được tin cậy** qua backend.

### 3.3 Vai trò của Zustand và trạng thái

Store (`stores/use-auth-store.ts`) khởi tạo ở `status: "loading"`. Ba trạng thái:

- `loading`: chưa biết; **không render nội dung bảo vệ**.
- `authenticated`: có `user` + `roles` (từ backend).
- `unauthenticated`: không có session hợp lệ.

Frontend **không** coi claim JWT giải mã cục bộ là bằng chứng xác thực; chỉ dùng để
đọc claim khi cần. Bằng chứng là phản hồi backend (`/api/profile`).

---

## 4. Luồng đăng nhập

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant L as LoginPage/LoginForm
    participant S as Auth Store
    participant A as Axios Client
    participant B as Backend /api/auth/login

    U->>L: Nhập email/password, Submit
    L->>A: login(payload)
    A->>B: POST /api/auth/login
    B-->>L: { access_token, refresh_token, user[roles] }
    L->>L: AuthService.saveTokens(tokens)
    L->>S: setSession(user, roles)  [status=authenticated]
    L->>L: Đọc `next` (nếu hợp lệ) hoặc getRedirectPath(roles)
    L-->>U: router.replace(destination)
```

- `LoginForm` (`features/auth/components/LoginForm.tsx`): lưu token, cập nhật store,
  sau đó redirect. Nếu có query param `next` hợp lệ (qua `getSafeNextPath`) sẽ đi về
  đó; nếu không về default landing theo ưu tiên role (`getRedirectPath`).
- `getRedirectPath` (`features/auth/utils/get-redirect-path.ts`): ưu tiên
  `ADMIN > CLINIC_ADMIN > CUSTOMER`.

---

## 5. Luồng OAuth callback

- Callback ở `app/(auth)/auth/callback/page.tsx` (không áp guard bảo vệ; phải xử lý
  trước khi redirect).
- Đọc token từ URL hash (`#access_token=...`), nếu thiếu/role không hợp lệ →
  redirect `/login?error=oauth_failed` (không lộ token).
- Lưu token qua `AuthService.saveTokens`.
- Gọi `restoreSession()` để **xác thực qua backend** (`/api/profile`) và lấy `roles`
  tin cậy — không dùng role từ hash làm quyết định.
- Khi session xác thực được → `router.replace(getRedirectPath(roles))` và dọn hash
  (`history.replaceState`) để không còn token trong URL.
- Nếu xác thực thất bại → `/login?error=oauth_failed`.

Callback **không** redirect trước khi xử lý kết quả xác thực.

---

## 6. Luồng truy cập protected routes (chống flicker)

### 6.1 Server-side (`protectServerRoute` — `lib/auth-server.ts`)

Mỗi layout bảo vệ là async Server Component và gọi `protectServerRoute([roles])`
**trước khi render children**:

1. Đọc cookie `accessToken` (`cookies()`).
2. Không có → `redirect("/login")` (không render nội dung).
3. Có token → gọi `GET /api/profile` để lấy role. Nếu backend xác thực được và role
   thiếu → `redirect("/404")`.
4. Nếu backend không truy cập được (ví dụ lúc build) → không redirect, để client guard
   xử lý sau hydration (tránh build fail).

`IS_BUILD` (`NEXT_PHASE === "phase-production-build"`) cho phép bỏ qua redirect lúc
prerender để build an toàn.

### 6.2 Client-side (defense-in-depth — `ClientAuthGuard` + `useAuthGuard`)

- Trong `loading` → **không** render nội dung bảo vệ (layout dùng `AuthLoadingFallback`
  ở một số nơi; `ClientAuthGuard` chỉ redirect khi đã biết trạng thái).
- `unauthenticated` → `router.replace(buildLoginRedirectUrl(pathname, search))` (giữ
  `next` đã sanitize).
- Đã đăng nhập nhưng thiếu role → `router.replace("/404")`.
- `ClientAuthGuard` **luôn render children** để tránh hydration mismatch; chỉ redirect.

### 6.3 Phân bố guard theo layout

| Layout | Server | Client |
|---|---|---|
| `(share)` | `protectServerRoute()` (auth, mọi role) | `ClientAuthGuard` (không role) |
| `admin` | `protectServerRoute(["ADMIN"])` | `ClientAuthGuard(["ADMIN"])` |
| `clinic-admin` | `protectServerRoute(["CLINIC_ADMIN"])` | `ClientAuthGuard(["CLINIC_ADMIN"])` |
| `customer` | `protectServerRoute(["CUSTOMER"])` | `ClientAuthGuard(["CUSTOMER"])` |
| `(index)` | Không guard | Không guard |
| `(auth)` login/register | — | Redirect nếu đã đăng nhập → default landing |
| callback | Không guard | Xử lý rồi mới redirect |

`app/(auth)/login/page.tsx` và `app/(auth)/register/page.tsx` là Client Component:
hiện `AuthLoadingFallback` khi `loading`; nếu `authenticated` → redirect
`router.replace(getRedirectPath(roles))` (default landing, không dùng `next` theo đúng
luồng "đã đăng nhập vào login/register thì về landing").

### 6.4 Chống flicker và redirect loop

- Server redirect trước khi render → người chưa đăng nhập không bao giờ thấy nội dung
  bảo vệ trong HTML.
- Client guard không render children khi `loading` ở trang login/register, và chỉ
  redirect khi đã có trạng thái (không redirect trong khi `loading`).
- `useAuthGuard` dùng `.replace` (không tạo history), và server/client redirect cùng
  đích (`/login`, `/404`) nên không vòng lặp. `/login` và `/404` không bị guard.
- Guard không tự tạo redirect khi `status === "loading"`.

---

## 7. Luồng Axios và refresh token

### 7.1 Request interceptor (`api/axios-client.ts`)

- Gắn `Accept-Language`.
- Bỏ qua token cho endpoint công khai (`/auth/login`, `/auth/register`,
  `/auth/refresh`, `/auth/google`) hoặc khi `skipAuth`.
- Ngược lại, gắn `Authorization: Bearer <accessToken>` từ `AuthService.getAccessToken()`.

### 7.2 Response interceptor

- **401**: nếu request đủ điều kiện (không phải login/refresh/logout, chưa `_retry`, không
  `skipAuth`):
  - Nếu token trên request khác token hiện tại (stale) → thử lại ngay với token mới.
  - Nếu có session → `refreshAccessToken()` (single-flight), gắn token mới, **thử lại
    đúng 1 lần** (`_retry = true`).
  - Nếu refresh thất bại → `clearAuthSession()` + redirect `/login` + reject.
  - Không có session → trả 401 bình thường (không refresh).
- **403**: **không** refresh, **không** coi là hết session. Giữ lỗi cho API caller
  (toast + `ApiError`). Quyền route có thể redirect `/404` ở tầng guard.
- **5xx / network (không response)**: giữ session, không redirect login, trả
  `ApiError` (503 cho network).
- Không refresh endpoint trong `NO_REFRESH_ENDPOINTS` để tránh đệ quy.

### 7.3 Single-flight refresh

`refreshAccessToken()` trong `api/auth-session.ts` giữ `refreshPromise`. Nhiều request 401
song song **chia sẻ một** request refresh (per browser tab). Response refresh được lưu
token trước khi retry; `refreshPromise` reset về `null` trong `finally`.

```mermaid
sequenceDiagram
    participant R1 as Request A (401)
    participant R2 as Request B (401)
    participant Axios as Axios Client
    participant S as Auth Session Module
    participant B as Backend /api/auth/refresh

    R1->>A: nhận 401
    R2->>A: nhận 401 (song song)
    A->>S: refreshAccessToken() (R1)
    S-->>S: tạo refreshPromise
    A->>S: refreshAccessToken() (R2)
    S-->>S: trả lại refreshPromise (không gọi lại backend)
    S->>B: POST /api/auth/refresh (1 request)
    B-->>S: new access/refresh token
    S->>S: saveTokens
    S-->>A: new access token
    S-->>R1: retry request A
    S-->>R2: retry request B (token mới)
```

> Lưu ý: single-flight per-tab **không** giải quyết race của refresh token rotation
> giữa **các tab** khác nhau. Xem mục 12.

---

## 8. Phân quyền theo role

- `UserRole = "ADMIN" | "CLINIC_ADMIN" | "CUSTOMER"` trong
  `features/profile/types/profile-user.types.ts`.
- **Chuẩn hoá role**: `restoreSession`/`auth-server` lọc role chỉ giữ 3 giá trị hợp lệ.
- **Nhiều role**: một user có thể có nhiều role; authorization kiểm tra **membership**
  (có role đó hay không), không dùng ưu tiên.
- **Ưu tiên landing** (chỉ để chọn trang đích mặc định): `ADMIN > CLINIC_ADMIN > CUSTOMER`
  trong `getRedirectPath`. **Không** dùng ưu tiên này để cấp quyền.
- Ví dụ:
  - ADMIN + CUSTOMER → về `/admin/dashboard`, được `/admin/**` và `/customer/**`.
  - ADMIN + CLINIC_ADMIN → được cả `/admin/**` và `/clinic-admin/**`.
  - ADMIN **không** tự động được `/clinic-admin/**` hay `/customer/**` trừ khi có role.
  - CLINIC_ADMIN **không** được `/customer/**`.

Route→role mapping tập trung tại layouts (`protectServerRoute`/`ClientAuthGuard`)
và không dùng helper landing làm kiểm tra phân quyền.

---

## 9. Phân biệt 401, 403, 404 (ví dụ PetCare)

| Mã | Nghĩa | Ví dụ PetCare | Xử lý frontend |
|---|---|---|---|
| 401 | Chưa xác thực / token hết hạn | Không có token; access token hết hạn | Refresh nếu có refresh token; nếu không → clear session + `/login` |
| 403 | Đã xác thực nhưng thiếu quyền | CUSTOMER gọi endpoint chỉ dành ADMIN | Không refresh; giữ lỗi; guard route → `/404` |
| 404 | Không tồn tại / giấu tồn tại | CUSTOMER mở `/admin/dashboard` (frontend) → `/404`; backend có thể 404 cho resource không thuộc quyền | Redirect `/404` ở guard; backend 404 giữ nguyên |

**Không** đổi toàn bộ 403 thành 404 hay 401 thành 404. Biên an toàn thực sự là
backend.

---

## 10. Logout và dọn cache

- `ProfileLogout` (trong `features/profile/components/profile-view/ProfileLogout.tsx`)
  gọi `POST /api/auth/logout` (kèm refresh token) khi có thể; **luôn** xóa session
  local cả khi success lẫn error → hoạt động cả khi access token đã hết hạn.
- `clearAuthSession()` (`api/auth-session.ts`) xóa:
  - Cookie `accessToken`, `refreshToken` (`AuthService.clearTokens`).
  - Zustand store (`clearAuth` → `user:null`, `roles:[]`, `unauthenticated`).
  - TanStack Query private keys: `["profile","identity"]`, `["user-profile"]`,
    `["roles"]` (dùng `removeQueries` với query key — không xóa dữ liệu public khác).
- Trang login/register và callback đều không hiển thị data của user cũ. Khi login tài
  khoản mới, store/query được thay thế; session cũ đã bị xóa.
- `api/auth-service.ts` `clearTokens` cũng gọi `clearAdminPetSearch()` (search session
  riêng của admin) để không giữ data riêng.

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant PL as ProfileLogout
    participant A as Axios
    participant B as Backend /api/auth/logout
    participant S as clearAuthSession

    U->>PL: Click Logout
    PL->>A: logout({ refresh_token })
    A->>B: POST /api/auth/logout
    B-->>PL: 200 hoặc lỗi
    PL->>S: clearAuthSession()
    S-->>S: xóa cookie + store + query private
    PL-->>U: router.replace("/login")
```

---

## 11. Danh sách file đã tạo/chỉnh sửa

### Tạo mới

| File | Trách nhiệm | Thay đổi / Lý do |
|---|---|---|
| `stores/use-auth-store.ts` | Zustand store: `user`, `roles`, `status` | Nguồn state duy nhất; tránh nhiều state auth độc lập |
| `api/auth-session.ts` | Session module: `restoreSession`, `refreshAccessToken`, `clearAuthSession` | Cách thu dữ liệu/xác thực/xóa tập trung; single-flight refresh |
| `components/providers/auth-provider.tsx` | Khởi tạo session khi mount (root layout) | Restore sau reload |
| `lib/auth-server.ts` | `protectServerRoute` (server-side redirect) | Bảo vệ trước khi render; `/login` `/404` |
| `features/auth/hooks/use-auth-guard.ts` | Guard client (redirect + sanitize `next`) | Defense-in-depth; dùng `useShallow` tránh loop |
| `components/auth/client-auth-guard.tsx` | Wrapper guard client, luôn render children | Tránh hydration mismatch |
| `components/auth/auth-loading-fallback.tsx` | Fallback khi `loading` | Không render content bảo vệ sớm |
| `app/404/page.tsx` | Trang 404 (redirect target) | Đích cho phân quyền sai role |
| `features/use-auth-store.test.ts` | Test store state transitions | — |
| `features/auth/hooks/use-auth-guard.test.tsx` | Test route access policy + sanitize next | — |
| `features/api/auth-session.test.ts` | Test single-flight refresh, restore, clear | — |
| `features/auth/utils/get-redirect-path.test.ts` (mở rộng) | Test landing priority + safe next | — |

### Chỉnh sửa

| File | Trách nhiệm | Thay đổi / Lý do |
|---|---|---|
| `api/axios-client.ts` | Request/response interceptor | Dùng `refreshAccessToken`/`clearAuthSession` tập trung; 401 retry 1 lần; 403 không refresh |
| `app/layout.tsx` | Root layout | Bọc `AuthProvider` |
| `app/(share)/layout.tsx` | Async server layout | `protectServerRoute()` + `ClientAuthGuard` |
| `app/admin/layout.tsx` | Async server layout | `protectServerRoute(["ADMIN"])` + guard |
| `app/clinic-admin/layout.tsx` | Async server layout | `protectServerRoute(["CLINIC_ADMIN"])` + guard |
| `app/customer/layout.tsx` | Async server layout | `protectServerRoute(["CUSTOMER"])` + guard |
| `app/(auth)/login/page.tsx` | Client page | Fallback khi loading; authenticated → default landing |
| `app/(auth)/register/page.tsx` | Client page | Như login |
| `app/(auth)/auth/callback/page.tsx` | Callback | `restoreSession` rồi mới redirect; dọn hash |
| `features/profile/components/profile-view/ProfileLogout.tsx` | Logout | Dùng `clearAuthSession` (xóa store+query) |
| `features/auth/components/LoginForm.tsx` | Login | Honor `next` (sanitized) sau login |
| `features/auth/utils/get-redirect-path.ts` | Landing + helpers | Thêm `getSafeNextPath`, `buildLoginRedirectUrl` |
| `messages/en.json`, `messages/vi.json` | i18n | Thêm `common.notFound`, `common.backToHome` |
| `features/auth/components/LoginForm.test.tsx` | Test | Sửa kỳ vọng `/clinic/dashboard` → `/clinic-admin/dashboard` (URL đúng theo spec) |

---

## 12. Lưu ý bảo mật và hạn chế

- **Token storage**: token trong cookie (js-cookie) để Axios gửi header. Cookie nên được
  đặt `HttpOnly; Secure; SameSite` ở backend để giảm rủi ro XSS; hiện frontend ghi
  cookie cho tiện client-side — xem đây là điểm cần siết ở backend.
- **JWT verification boundary**: frontend không secret JWT; xác thực thực sự qua backend
  (`/api/profile`). Giải mã JWT cục bộ chỉ để đọc claim, không phải bằng chứng.
- **Refresh token rotation**: backend có thể trả refresh token mới; frontend lưu nếu có.
  Single-flight per-tab **không** giải quyết race rotation giữa nhiều tab. Khuyến nghị:
  backend phát hành refresh token dùng chung/hoặc cơ chế đồng bộ tab.
- **Stale role claims**: server/client dùng `/api/profile` hiện tại, nhưng JWT có thể chứa
  role cũ; backend vẫn phải kiểm tra quyền tại thời điểm request.
- **Trạng thái role trong UI** không phải biên an toàn; backend guard là nguồn cuối.
- **Cross-tab**: logout/refresh ở một tab không tự động cập nhật tab khác ngay (không có
  event/broadcast). Đây là hạn chế đã biết.
- **Backend authorization**: ownership (đúng user/clinic) phải kiểm tra server; IDOR phải
  chặn. Frontend không thể thêm quyền.
- **Không** xác định quyền dựa trên role trong localStorage/cookie client.

---

## 13. Kiểm thử và xác minh

Các lệnh đã chạy (repo root):

```bash
npx tsc --noEmit          # Type-check → pass (0 lỗi)
npx eslint .              # Lint → 0 lỗi (3 warning pre-existing ngoài phạm vi)
npx vitest run            # 178 tests pass (20 files)
npx next build            # Build production → exit 0
```

Test đã thêm:
- `features/use-auth-store.test.ts` — chuyển trạng thái store.
- `features/auth/hooks/use-auth-guard.test.tsx` — chính sách truy cập route, sanitize `next`, nhiều role, không grant ADMIN clinic-admin.
- `features/api/auth-session.test.ts` — single-flight refresh, restore (đăng nhập/hết hạn/refresh fail), `clearAuthSession` dọn query.
- `features/auth/utils/get-redirect-path.test.ts` — ưu tiên landing + `getSafeNextPath`/`buildLoginRedirectUrl` chống open redirect.

Kịch bản manual (không tự động hoá được do cần backend thật):
- Đăng nhập → redirect đúng landing theo role.
- Refresh token hết hạn → clear session + `/login`.
- Logout → không còn dữ liệu private của user cũ.
- Đổi tài khoản → không lộ data cũ.

---

## 14. FAQ

- **Hệ thống biết user hiện tại là ai?** Token trong cookie; `/api/profile` (backend)
  trả user/roles tin cậy; store lưu chúng. Không dựa vào claim JWT cục bộ.
- **Vì sao cần Zustand nếu đã có JWT?** JWT là credential, Zustand là **state UI**
  (user/roles/status) để render/guard/khởi tạo nhất quán; không thay thế xác thực.
- **Vì sao cần Proxy/server guard nếu đã có Axios?** Axios chỉ bảo vệ request; server
  guard chặn render nội dung bảo vệ trước khi trả HTML (không flicker) và redirect sớm.
- **Vì sao cần client guard nếu đã có Proxy?** Defense-in-depth cho navigation client,
  trường hợp session đổi sau hydration; không thay thế backend.
- **`(index)` và `(share)` khác nhau?** `(index)` công khai (đã/không đăng nhập đều vào
  được); `(share)` yêu cầu đăng nhập, mọi role.
- **Vì sao không chỉ kiểm tra role ở frontend?** Frontend không đáng tin; backend guard
  + ownership là biên an toàn.
- **401 vs 403?** 401 = chưa/xác thực hết (có thể refresh); 403 = đã xác thực nhưng
  thiếu quyền (không refresh).
- **Tại sao không đổi mọi 403 thành 404?** Mỗi mã có nghĩa khác nhau; 403 giữ thông tin
  "đã xác thực nhưng không được", 404 là "không tồn tại/giấu tồn tại".
- **Single-flight refresh giải quyết gì?** Nhiều 401 song song chỉ 1 request refresh,
  tránh rotation race trong tab và giảm tải.
- **Làm sao tránh Admin page flicker khi CUSTOMER truy cập?** Server guard redirect
  `/404` trước khi render; client guard không render content bảo vệ khi chưa xác định.
- **Refresh token hết hạn thì sao?** `restoreSession`/refresh thất bại → `clearAuthSession`
  + redirect `/login`.
- **User nhiều role xử lý thế nào?** Kiểm tra membership; landing chọn ưu tiên nhưng
  quyền dựa trên role thực.
- **Vì sao ADMIN không mặc định vào clinic-admin/customer?** Quyền theo role thực, không
  theo ưu tiên; ADMIN phải có role tương ứng.
