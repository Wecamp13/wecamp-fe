# Header Implement

## 1. Tổng quan

Mục tiêu refactor ban đầu là xây dựng một Header dùng chung duy nhất (`PortalHeader`) cho cả ba cổng authenticated portal (ADMIN, CLINIC_ADMIN, CUSTOMER). Trạng thái cuối cùng (xem mục 15, là nguồn tham chiếu hiện hành): ADMIN và CLINIC_ADMIN dùng `PortalHeader` trong layout sidebar của mình; CUSTOMER và PUBLIC/SHARE dùng chung `PublicHeader` (variant `"customer"` / `"public"`) với brand website, điều hướng ngang, notification chỉ hiển thị khi đã xác thực, language switcher và account dropdown. Các mục 1–14 ghi lại lịch sử refactor trước đó.

Phạm vi thay đổi:
- Tạo `components/layout/shared/PortalHeader.tsx`.
- Sửa lỗi runtime Base UI `MenuGroupContext is missing` trong `components/ui/dropdown-menu.tsx`.
- Tích hợp `PortalHeader` vào ba layout portal (`app/admin`, `app/clinic-admin`, `app/customer`).
- Bổ sung dịch tiếng Anh và tiếng Việt (`messages/en.json`, `messages/vi.json`).
- Tài liệu hóa tại `docs/header-implement.md`.

Không thay đổi kiến trúc xác thực, phân quyền, ánh vai trò, guards hay middleware. Không tạo Header riêng cho từng cổng.

## 2. Kiến trúc Header

### Lý do dùng một PortalHeader chung

Ba cổng portal chia sẻ cùng cấu trúc Header: nút mở Sidebar, tiêu đề, chuyển-theme, chuyển ngôn ngữ, phân cách, menu tài khoản (avatar, tên, email, nhãn vai trò, chuyển cổng, hồ sơ, đổi mật khẩu, đăng xuất). Tách riêng Header từng cổng gây trùng lặp JSX và khó bảo trì. `PortalHeader` duy nhất đảm bảo giao diện nhất quán và xử lý multi-role switching ở một nơi.

### Vị trí component

`components/layout/shared/PortalHeader.tsx`

### Props

```tsx
type Portal = "admin" | "clinic-admin" | "customer";

interface PortalHeaderProps {
  portal: Portal;
  title: string;
  showSidebar?: boolean;
}
```

### Trách nhiệm

- Render `SidebarTrigger` + phân cách dọc + tiêu đề bên trái khi `showSidebar` là true (mặc định true với admin/clinic-admin; customer không có sidebar nên truyền `showSidebar={false}`).
- Render nút bật/tắt theme (Sun/Moon), nút chuyển ngôn ngữ (CircleFlag), phân cách bên phải.
- Render menu tài khoản mở từ avatar (DropdownMenu).
- Hiển thị tên, email, nhãn vai trò đã gán.
- Hiển thị danh sách cổng có thể chuyển dựa trên tất cả vai trò đã gán của người dùng.
- Đánh dấu cổng hiện tại; vô hiệu hóa mục cổng hiện tại.
- Điều hướng đến destination đã xác thực của mỗi cổng.
- Giữ nguyên hành vi loading (Skeleton) và đăng xuất qua `useAuth`.

Phần dùng chung: toàn bộ giao diện, menu, theme, ngôn ngữ, logout. Phần phụ thuộc portal: giá trị `portal`, `title`, cổng hiện tại (xác định từ `pathname`), danh sách cổng có sẵn (xác định từ vai trò đã gán).

## 3. Cấu trúc component

```
components/
└── layout/
    ├── PublicHeader.tsx              (dùng chung cho (index) và (share), auth-aware)
    ├── shared/
    │   ├── PortalHeader.tsx          (dùng chung 3 cổng authenticated)
    │   ├── AccountDropdown.tsx       (menu tài khoản dùng chung)
    │   ├── ThemeToggle.tsx           (nút theme dùng chung)
    │   └── LanguageSwitcher.tsx      (chuyển ngôn ngữ dùng chung)
    ├── admin/
    │   └── AdminSidebar.tsx          (giữ nguyên)
    ├── clinic-admin/
    │   └── ClinicAdminSidebar.tsx    (giữ nguyên)
    ├── public/
    │   └── PublicFooter.tsx
    ├── Footer.tsx
    ├── SidebarUserMenu.tsx
    └── DashboardSidebar.tsx
```

- Các header cũ `components/layout/CustomerHeader.tsx`, `components/layout/Header.tsx` và các bản nháp `components/layout/admin/AdminHeader.tsx`, `components/layout/clinic-admin/ClinicAdminHeader.tsx`, `components/layout/customer/CustomerHeader.tsx` đã được xóa vì không còn được import.
- `PortalHeader` dùng `AccountDropdown`, `ThemeToggle`, `LanguageSwitcher` dùng chung; ADMIN và CLINIC_ADMIN dùng `SidebarProvider` riêng để bọc cả sidebar và `PortalHeader`; CUSTOMER không có sidebar nên không dùng `SidebarProvider` và truyền `showSidebar={false}` cho `PortalHeader`. Không lồng `SidebarProvider`.
- `PublicHeader` dùng cùng bộ control dùng chung và `AccountDropdown`; `(share)` truyền `showGuestActions={false}` để không bao giờ hiển thị Login/Register.

## 4. Tích hợp Layout

| Route group | Header | Ghi chú |
|---|---|---|
| `admin` | `PortalHeader portal="admin"` | `app/admin/layout.tsx` |
| `clinic-admin` | `PortalHeader portal="clinic-admin"` | `app/clinic-admin/layout.tsx` |
| `customer` | `PortalHeader portal="customer" showSidebar={false}` | `app/customer/layout.tsx`; không có sidebar, không có `SidebarProvider` |
| `(index)` | `PublicHeader` | Công cộng; khách thấy Login/Register, người đã đăng nhập thấy `AccountDropdown` |
| `(share)` | `PublicHeader showGuestActions={false}` | Trang chia sẻ yêu cầu đăng nhập; không hiển thị Login/Register |
| `(auth)` | không có Header portal | Giữ nguyên thiết kế trang xác thực |

ADMIN và CLINIC_ADMIN dùng `SidebarProvider` riêng của mình để bọc cả sidebar và `PortalHeader`; CUSTOMER không có sidebar nên không dùng `SidebarProvider`. `ClientAuthGuard`, `ServerAuthGate` và guards hiện tại không được thay đổi.

## 5. Multi-role Portal Switching

Ánh xạ vai trò → cổng → destination (lấy từ `lib/portal.ts`):

| Role | Portal | Destination |
|---|---|---|
| ADMIN | admin | `/admin/dashboard` |
| CLINIC_ADMIN | clinic-admin | `/clinic-admin/dashboard` |
| CUSTOMER | customer | `/clinics` |

Cách xác định cổng có sẵn:
- Dùng `availablePortals(roles)` lọc `PORTALS` theo **tất cả** vai trò đã gán của người dùng (không chỉ dùng vai trò hiệu lực/mặc định).
- Người dùng có nhiều vai trò sẽ thấy nhiều mục cổng tương ứng.

Cách xác định cổng hiện tại:
- `getCurrentPortal(pathname)` theo tiền tố URL (`/admin`, `/clinic-admin`, `/customer`).

Cách chuyển cổng:
- Mỗi mục cổng trong dropdown là `DropdownMenuItem` với `onClick` gọi `router.push(p.destination)`.
- Mục cổng hiện tại bị vô hiệu hóa và kèm nhãn "Current Portal" / "Khu vực hiện tại".
- Không hiển thị cổng mà người dùng không có vai trò tương ứng.
- Không thay đổi store xác thực, không logout/login lại, không tạo phiên mới.

## 6. Dropdown Bug Fix

### Nguyên nhân

`DropdownMenuLabel` trong `components/ui/dropdown-menu.tsx` render trực tiếp `MenuPrimitive.GroupLabel`. Trong Base UI, `GroupLabel` yêu cầu phải nằm trong `<Menu.Group>`; ngược lại ném lỗi:

```
Base UI: MenuGroupContext is missing.
Menu group parts must be used within <Menu.Group> or <Menu.RadioGroup>.
```

Khi nhấn avatar, dropdown mở và `DropdownMenuLabel` được render ngoài Group → lỗi MenuGroupContext.

### File gây lỗi

`components/ui/dropdown-menu.tsx`

### Cách khắc phục

Bọc `MenuPrimitive.GroupLabel` bên trong `MenuPrimitive.Group` trong wrapper `DropdownMenuLabel`. Cách này giữ ngược tương thích: các dropdown hiện tại dùng `DropdownMenuLabel` tiếp tục hoạt động, không cần thêm wrapper tại mỗi điểm gọi.

### Component Base UI dùng

`DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuLabel` (bây giờ nhóm trong `MenuPrimitive.Group`), `DropdownMenuSeparator`, `DropdownMenuItem`.

### Kết quả kiểm chứng

- Nhấn avatar mở dropdown không còn lỗi MenuGroupContext.
- Thông tin tài khoản, nhãn vai trò, mục chuyển cổng, hồ sơ, đổi mật khẩu, đăng xuất render đúng.
- Không có console lỗi mới sau khi sửa.

## 7. i18n

Namespace dùng: `common` (theme, language), `auth_menu` (account menu, nhãn vai trò), `portal` (cổng, switch, current, logout...), plus namespace mặc định `tp` cho các key portal.

Translation keys mới / tái sử dụng:

- `common.theme.toggle`: Toggle theme / Chuyển giao diện.
- `common.language.switch_to`: Switch to {language} / Chuyển sang {language}.
- `common.language.vietnamese`: Tiếng Việt.
- `common.language.english`: Tiếng Anh.
- `auth_menu.account_menu`: Account menu / Menu tài khoản.
- `auth_menu.account`: Account / Tài khoản.
- `auth_menu.role_admin`: Admin / Quản trị viên.
- `auth_menu.role_clinic_admin`: Clinic Admin / Quản lý phòng khám.
- `auth_menu.role_customer`: Customer / Khách hàng.
- `portal.logout`: Logout / Đăng xuất (đã có).
- `portal.switch`, `portal.current`, `portal.account`, `portal.profile`, `portal.change_password`: đã có.

File cập nhật: `messages/en.json`, `messages/vi.json`. Cả hai giữ cấu trúc nhất quán, không trùng khóa. JSON đã kiểm tra cú pháp qua type-check/lint.

Language switcher:
- Dùng `useLangStore` (`language`, `changeLang`).
- `vi` → cờ `vn`; `en` → cờ `gb` qua `CircleFlag`.
- `useTransition` + `router.refresh()` giữ nguyên route khi đổi ngôn ngữ.
- Không tạo trạng thái ngôn ngữ riêng.

## 8. Theme và UI

- Semantic tokens: `bg-background`, `border-b`, `bg-border`, `text-primary`, `text-muted-foreground`, `text-foreground`, `bg-muted`.
- Header giữ nguyên thành phần tham khảo: `h-14`, `px-4`, flex items-center justify-between, gap-4.
- Nút theme: ghost, `icon-lg`, `size-10`; biểu tượng Sun/Moon giữ nguyên hiệu ứng xoay/ scale dark.
- Nút ngôn ngữ: ghost, `h-10`, `px-2.5`; `CircleFlag size-4`; chữ `text-xs font-semibold uppercase tracking-wide`.
- Avatar `size-7`; mục tài khoản `h-10 gap-2 px-1.5 sm:pr-3`; tên `max-w-36 truncate sm:inline`; mũi tên `size-4`; dropdown `w-64 min-w-64`; nhãn `px-2 py-2 space-y-1`; nhãn vai trò `rounded-full bg-muted px-2 py-0.5 text-[10px]`; biểu tượng menu `h-4 w-4`.
- Hỗ trợ light/dark qua `next-themes`, không tạo trạng thái theme riêng, không hardcode màu trong JSX.

## 9. Files Changed

New files:
- `components/layout/shared/PortalHeader.tsx`
- `components/layout/shared/AccountDropdown.tsx`
- `components/layout/shared/ThemeToggle.tsx`
- `components/layout/shared/LanguageSwitcher.tsx`
- `components/layout/shared/PortalHeader.test.tsx`
- `components/layout/shared/AccountDropdown.test.tsx`
- `components/layout/PublicHeader.test.tsx`
- `lib/portal.ts`
- `docs/header-implement.md`

Modified files:
- `components/ui/dropdown-menu.tsx` (sửa DropdownMenuLabel bọc trong Group)
- `app/admin/layout.tsx` (dùng PortalHeader thay AdminHeader)
- `app/clinic-admin/layout.tsx` (dùng PortalHeader thay ClinicAdminHeader)
- `app/customer/layout.tsx` (dùng PortalHeader với `showSidebar={false}` vì không có sidebar)
- `app/(share)/layout.tsx` (truyền `showGuestActions={false}` cho PublicHeader)
- `components/layout/PublicHeader.tsx` (auth-aware: guest Login/Register hoặc account dropdown)
- `components/layout/shared/PortalHeader.tsx` (dùng các component dùng chung; giữ prop `showSidebar`)
- `components/layout/shared/AccountDropdown.tsx` (đầy đủ menu tài khoản, multi-role, logout)
- `components/layout/shared/ThemeToggle.tsx`, `LanguageSwitcher.tsx` (đồng nhất với ADMIN/CLINIC_ADMIN)
- `vitest.config.mts` (bao gồm test dưới `components/layout/**`)
- `messages/en.json` (bổ sung khóa i18n)
- `messages/vi.json` (bổ sung khóa i18n)

Deleted files:
- `components/layout/CustomerHeader.tsx` (bản root đã bị thay thế bởi `PortalHeader`)
- `components/layout/Header.tsx` (`DashboardHeader` không còn được sử dụng)
- `components/layout/admin/AdminHeader.tsx` (không còn được sử dụng)
- `components/layout/clinic-admin/ClinicAdminHeader.tsx` (không còn được sử dụng)
- `components/layout/customer/CustomerHeader.tsx` (không còn được sử dụng)

Moved files: không di chuyển file nào.

## 10. Verification Results

- TypeScript type-check (`pnpm type-check` / `tsc --noEmit`): thành công, không lỗi.
- ESLint (`pnpm lint`): thành công, 0 lỗi (còn 4 cảnh báo có sẵn ngoài phạm vi Header: `Footer.tsx`, `LoginForm.tsx`, `ClinicRegisterForm.tsx`, `features/roles/components/columns.tsx`).
- Vitest (`pnpm test`): 37 file, 332 test thành công. Header có 20 test mới: `PortalHeader.test.tsx` (5), `PublicHeader.test.tsx` (7), `AccountDropdown.test.tsx` (8).
- Production build (`pnpm build` / `next build`): thành công, 42 route được generated.
- Dropdown runtime: MenuGroupContext lỗi đã được khắc phục; test mở dropdown, kiểm tra role/portal/link/logout đều pass (chưa chạy browser automation).
- Multi-role: `availablePortals` lọc theo tất cả vai trò đã gán, hỗ trợ mọi tổ hợp 3 vai trò.
- i18n: English và Vietnamese có đầy đủ các chuỗi Header mới.
- Theme: light/dark giữ nguyên hành vi `next-themes`.
- `PortalHeader` không provider: test xác nhận render không throw với `showSidebar={false}` và với mặc định customer; test khác xác nhận vẫn throw khi render trigger không có provider.
- Provider cho portal có sidebar: `app/admin/layout.tsx` và `app/clinic-admin/layout.tsx` bọc `SidebarProvider` quanh cả sidebar, `SidebarInset` và `PortalHeader`; không có `SidebarProvider` lồng nhau. `app/customer/layout.tsx` không có sidebar nên không dùng `SidebarProvider` và truyền `showSidebar={false}`.

Kết quả kiểm chứng dựa trên type-check, lint, test suite và production build thực tế. Kiểm thử trình duyệt thật (click trigger, mobile, dropdown, theme/language, multi-role switching) chưa được thực hiện trong môi trường này.

## 11. Remaining Issues

- Kiểm thử giao diện thực (browser automation: click sidebar trigger, mobile drawer, dropdown, theme/language, multi-role switching) chưa được chạy trong môi trường này; cần QA thủ công hoặc E2E.
- Các file header cũ không còn sử dụng đã được dọn dẹp (xem mục 9 và mục 13).

## 12. Fix lỗi `useSidebar must be used within a SidebarProvider`

### Nguyên nhân gốc

`PortalHeader` render `SidebarTrigger` vô điều kiện cho mọi cổng. `SidebarTrigger` gọi `useSidebar()`, và hook này ném lỗi khi không có `SidebarProvider` ở cây component cha. Trong khi đó:

- `app/admin/layout.tsx` và `app/clinic-admin/layout.tsx` bọc nội dung trong `SidebarProvider`.
- `app/customer/layout.tsx` là portal không có sidebar, không render `SidebarProvider`.
- `app/(index)`, `app/(share)` dùng `PublicHeader`; `app/(auth)` không có Header portal; các layout này cũng không có `SidebarProvider`.

Vì vậy khi vào `/customer/pets`, `PortalHeader portal="customer"` cố render `SidebarTrigger` ngoài `SidebarProvider`, gây lỗi runtime `useSidebar must be used within a SidebarProvider`.

### Quyết định kiến trúc

- Portal có sidebar (ADMIN, CLINIC_ADMIN): giữ nguyên `SidebarProvider` ở layout, bọc toàn bộ sidebar + `SidebarInset` + `PortalHeader` để trigger dùng đúng context và không mất state collapse/mobile/keyboard shortcut.
- Portal không có sidebar (CUSTOMER): thêm prop `showSidebar?: boolean` cho `PortalHeader`; mặc định `portal !== "customer"`, và `app/customer/layout.tsx` truyền tường minh `showSidebar={false}`. Khi `false`, `SidebarTrigger` không được render nên không gọi `useSidebar()`.
- Không thêm `SidebarProvider` thứ hai trong `PortalHeader`, không bỏ `SidebarTrigger` khỏi các portal có sidebar, không thay đổi `ServerAuthGate`, `ClientAuthGuard`, `ServerPageGuard` hay ma trận phân quyền.

### Cây provider/component cuối cùng

```tsx
// app/admin/layout.tsx và app/clinic-admin/layout.tsx
<SidebarProvider defaultOpen>
  <AdminSidebar /> {/* hoặc ClinicAdminSidebar */}
  <SidebarInset className="min-h-svh min-w-0">
    <PortalHeader portal="admin" title="Dashboard" />
    <ClientAuthGuard requiredRoles={ADMIN_ROLES}>
      <main>{content}</main>
    </ClientAuthGuard>
    <Footer />
  </SidebarInset>
</SidebarProvider>

// app/customer/layout.tsx
<div className="customer-shell min-h-svh bg-background text-foreground">
  <PortalHeader portal="customer" title="Pets" showSidebar={false} />
  <ClientAuthGuard requiredRoles={CUSTOMER_ROLES}>
    <main>{content}</main>
  </ClientAuthGuard>
</div>
```

### File thay đổi cho fix này

- `components/layout/shared/PortalHeader.tsx`: thêm prop `showSidebar`, mặc định tắt cho `customer`, chỉ render `SidebarTrigger` khi `showSidebar` là true.
- `app/customer/layout.tsx`: truyền `showSidebar={false}` cho `PortalHeader`.
- `components/layout/shared/PortalHeader.test.tsx`: kiểm tra không throw khi không có provider với `showSidebar={false}`/mặc định customer, trigger hoạt động (toggle) khi nằm trong `SidebarProvider`, và vẫn throw khi cố render trigger không có provider.
- `vitest.config.mts`: đưa test của `PortalHeader` vào phạm vi chạy Vitest.
- `docs/header-implement.md`: ghi lại nguyên nhân, quyết định kiến trúc và kết quả kiểm chứng.

### Kết quả kiểm chứng

- `/customer/pets`: `PortalHeader` render không cần `SidebarProvider` và không còn gọi `useSidebar()`.
- `/admin/dashboard`, `/clinic-admin/dashboard`: `PortalHeader` nằm trong `SidebarProvider` của layout tương ứng; trigger dùng đúng state sidebar của portal đó.
- Public `(index)` và `(share)` dùng `PublicHeader`, `(auth)` không có Header portal: không phụ thuộc `SidebarProvider`.
- Không có `SidebarProvider` lồng nhau.
- Type-check, lint, Vitest và production build đều chạy thành công như ghi ở mục 10.

## 13. Unify Public, Customer and Shared Headers (Final)

### Nguyên nhân gốc của các lỗi trước đó

- `PublicHeader` trước đây chỉ là header marketing tĩnh: không đọc `useAuthStore`, không có `Login`/`Register` và không có `ThemeToggle`/`LanguageSwitcher`/`AccountDropdown` dùng chung.
- `(share)` dùng cùng `PublicHeader` tĩnh nên người dùng đã đăng nhập không thấy avatar, tên, email, nhãn vai trò hay menu tài khoản.
- `CustomerHeader` cũ là placeholder bị comment, không được layout sử dụng; `app/customer/layout.tsx` đã chuyển sang `PortalHeader` nhưng cần đảm bảo không render `SidebarTrigger` và dùng đúng `AccountDropdown`.
- Các bản `AdminHeader`, `ClinicAdminHeader`, `CustomerHeader`, `Header` cũ còn sót lại nhưng không được import, gây trùng lặp và dễ nhầm khi bảo trì.

### Kiến trúc cuối cùng

- `components/layout/shared/ThemeToggle.tsx`: nút đổi theme dùng `next-themes`, nhãn `common.theme.toggle`, ghost `icon-lg` `size-10`, đồng nhất với ADMIN/CLINIC_ADMIN.
- `components/layout/shared/LanguageSwitcher.tsx`: chuyển VI/EN bằng `useLangStore` + `useTransition` + `router.refresh()`, hiển thị cờ và mã ngôn ngữ, nhãn `common.language.switch_to` / `vietnamese` / `english`.
- `components/layout/shared/AccountDropdown.tsx`: component tài khoản dùng chung duy nhất cho ADMIN, CLINIC_ADMIN, CUSTOMER, PUBLIC và SHARE. Hiển thị skeleton khi `status === "loading"`, ẩn khi chưa đăng nhập, và khi đã đăng nhập hiển thị avatar (hoặc initials), tên, email, nhãn vai trò, danh sách cổng được phép, link `/profile`, link `/profile/change-password`, đăng xuất.
- `components/layout/shared/PortalHeader.tsx`: header authenticated dùng chung cho 3 portal; chỉ compose `ThemeToggle`, `LanguageSwitcher`, `AccountDropdown` và `SidebarTrigger` (khi `showSidebar`). Không chứa logic auth hoặc menu riêng.
- `components/layout/PublicHeader.tsx`: header cho `(index)` và `(share)`, dùng cùng các control ở trên; nhánh guest chỉ hiển thị `Login` (`/login`) và `Register` (`/register`) khi `status === "unauthenticated" && showGuestActions`.
- `lib/portal.ts`: cấu hình cổng và hàm `availablePortals`, `getCurrentPortal` dùng chung cho multi-role switching.

### Trách nhiệm theo route group

| Route group | Header | Hành vi |
|---|---|---|
| `app/admin` | `PortalHeader portal="admin" title="Dashboard"` | Trong `SidebarProvider`, có `SidebarTrigger`, theme, language, account đầy đủ |
| `app/clinic-admin` | `PortalHeader portal="clinic-admin" title="Dashboard"` | Trong `SidebarProvider`, có `SidebarTrigger`, theme, language, account đầy đủ |
| `app/customer` | `PortalHeader portal="customer" title="Pets" showSidebar={false}` | Không có sidebar/`SidebarProvider`/`SidebarTrigger`; vẫn có theme, language, account đầy đủ |
| `app/(index)` | `PublicHeader` | Khách: theme + language + Login/Register. Đã đăng nhập: theme + language + `AccountDropdown` |
| `app/(share)` | `PublicHeader showGuestActions={false}` | Yêu cầu đăng nhập; không bao giờ hiển thị Login/Register; đã đăng nhập hiển thị `AccountDropdown` (loading hiển thị skeleton) |
| `app/(auth)` | Không có portal header | Giữ nguyên layout auth |

### Guest vs authenticated ở `PublicHeader`

- `status` lấy trực tiếp từ `useAuthStore` (`loading` / `authenticated` / `unauthenticated`), không tạo state auth thứ hai.
- `loading`: không hiển thị Login/Register; nhánh account render skeleton của `AccountDropdown` để tránh nháy nút guest hoặc hydration mismatch.
- `unauthenticated`: nếu `showGuestActions` (mặc định `true`) thì hiển thị link Login `/login` và Register `/register`; nếu `showGuestActions={false}` (dùng cho `(share)`) thì không hiển thị guest actions.
- `authenticated`: không hiển thị Login/Register; hiển thị `AccountDropdown` (avatar, tên, email, role badges, portal switching, profile, change password, logout).
- Logout dùng đúng luồng hiện có: gọi mutation logout qua `useAuth`, `clearAuthSession()` để xóa token và reset `useAuthStore` ngay, rồi `router.replace("/login")`.

### Customer và Shared header

- Customer và Shared đều dùng chung `AccountDropdown`, `ThemeToggle`, `LanguageSwitcher` với ADMIN/CLINIC_ADMIN nên cùng kích thước, khoảng cách, typography, avatar, dropdown, trạng thái hover/focus và skeleton.
- `(share)` không có sidebar nên `PublicHeader` không render `SidebarTrigger`; customer cũng vậy do `showSidebar={false}`.
- Mọi user đã đăng nhập (ADMIN, CLINIC_ADMIN, CUSTOMER) đều thấy thông tin tài khoản và các cổng phù hợp với vai trò của mình trên cả `(share)` và `(index)`.

### Multi-role portal switching

- `availablePortals(roles)` lọc `PORTALS` theo toàn bộ vai trò đã gán của user.
- Mapping thực tế: `ADMIN` → `/admin/dashboard`; `CLINIC_ADMIN` → `/clinic-admin/dashboard`; `CUSTOMER` → `/clinics`.
- User nhiều vai trò thấy tất cả cổng được phép; user chỉ có `CUSTOMER` không thấy Admin/Clinic Admin portal.
- Cổng hiện tại xác định bằng `getCurrentPortal(pathname)` (theo tiền tố `/admin`, `/clinic-admin`, `/customer`) và được đánh dấu disabled kèm nhãn `portal.current`.
- Chuyển cổng chỉ gọi `router.push(destination)`, không sửa `useAuthStore`, không logout/login lại, không thay đổi route guard matrix.

### i18n

- Dùng lại các namespace hiện có: `common` (`theme.toggle`, `language.switch_to`, `language.vietnamese`, `language.english`, `nav.login`, `nav.register`, `nav.home`), `auth_menu` (`account_menu`, `account`, `role_admin`, `role_clinic_admin`, `role_customer`), `portal` (`admin`, `clinic_admin`, `customer`, `switch`, `current`, `account`, `profile`, `change_password`, `logout`).
- Bổ sung `common.nav.home` trong cả `messages/en.json` và `messages/vi.json` cho aria-label của logo.
- Không hardcode chuỗi hiển thị tiếng Việt/Anh trong component; hai file dịch có cấu trúc khóa tương ứng.

### SidebarProvider constraints

- ADMIN và CLINIC_ADMIN: `SidebarProvider` nằm ở layout tương ứng, bọc sidebar + `SidebarInset` + `PortalHeader`; `SidebarTrigger` dùng đúng context.
- CUSTOMER: không có sidebar, không có `SidebarProvider`, `PortalHeader` được truyền `showSidebar={false}` nên không gọi `useSidebar()`.
- `(index)`, `(share)`: dùng `PublicHeader`, không render `SidebarTrigger`/`SidebarProvider`.
- `(auth)`: không có portal header.
- Không tạo `SidebarProvider` lồng nhau và không đặt `SidebarProvider` trong `PortalHeader`.

### Files changed (final pass)

- Created/updated shared components: `components/layout/shared/AccountDropdown.tsx`, `ThemeToggle.tsx`, `LanguageSwitcher.tsx`, `PortalHeader.tsx`.
- Updated: `components/layout/PublicHeader.tsx`, `app/(share)/layout.tsx`, `app/customer/layout.tsx`, `app/admin/layout.tsx`, `app/clinic-admin/layout.tsx` (các layout portal dùng `PortalHeader`), `messages/en.json`, `messages/vi.json`, `vitest.config.mts`.
- Added tests: `components/layout/shared/AccountDropdown.test.tsx`, `components/layout/shared/PortalHeader.test.tsx`, `components/layout/PublicHeader.test.tsx`.
- Removed obsolete headers: `components/layout/CustomerHeader.tsx`, `components/layout/Header.tsx`, `components/layout/admin/AdminHeader.tsx`, `components/layout/clinic-admin/ClinicAdminHeader.tsx`, `components/layout/customer/CustomerHeader.tsx`.
- Updated docs: `docs/header-implement.md`.

### Verification results (final pass)

- `pnpm type-check`: pass, 0 errors.
- `pnpm lint`: pass, 0 errors; 4 pre-existing warnings outside header scope (`components/layout/Footer.tsx`, `features/auth/components/LoginForm.tsx`, `features/clinics/components/clinic-register/ClinicRegisterForm.tsx`, `features/roles/components/columns.tsx`).
- `pnpm test`: pass, 37 files / 332 tests; 20 new header tests cover loading skeleton, guest Login/Register, authenticated account display, `showGuestActions={false}`, role badges, multi-role portal visibility, portal switching without auth mutation, profile/change-password links, logout flow, localization, and SidebarProvider behavior.
- `pnpm build`: pass, 42 routes generated.
- Runtime UI/browser automation: not executed in this environment (no browser tooling); component behavior, markup, and auth integration are covered by unit/integration tests and production build.

## 14. Customer PortalHeader Visual Fix

### Root cause

ADMIN and CLINIC_ADMIN headers sit next to a dark sidebar that already carries the PetCare brand (`PawPrint` + wordmark) and the portal label. CUSTOMER has no sidebar, so its shared `PortalHeader` only rendered a small `"Pets"` text on the left. This made the customer header look like a generic toolbar detached from the rest of the PetCare product, even though its height, border, background, and right-side controls already matched ADMIN/CLINIC_ADMIN.

### Visual changes

- Added a CUSTOMER-only brand lockup on the left of `PortalHeader`:
  - Existing `PawPrint` icon from Lucide (`text-primary`, `size-5`).
  - Existing `PetCare` wordmark styling (`Pet` in `text-foreground`, `Care` in `text-primary`, bold, `whitespace-nowrap`).
  - Stacked localized portal label below the wordmark (`portal.customer`: `Customer Portal` / `Cổng khách hàng`), uppercase muted micro-label matching the sidebar header hierarchy.
- The brand lockup is a link to `/customer/pets`; its accessible label reuses `common.nav.home` (`PetCare - Home` / `PetCare - Trang chủ`).
- `app/customer/layout.tsx` now reads `portal.customer` with `getTranslations("portal")` instead of passing the hardcoded `"Pets"` title.
- ADMIN and CLINIC_ADMIN markup is unchanged: `SidebarTrigger`, divider, and plain `title` text still render exactly as before.
- Header height (`h-14`), horizontal padding (`px-4`), border (`border-b`), background (`bg-background`), and right-side control spacing were kept identical to ADMIN/CLINIC_ADMIN.
- No hardcoded colors, gradients, cards, shadows, or new logo assets were introduced; all styling uses existing tokens/classes (`text-primary`, `text-foreground`, `text-muted-foreground`, `bg-border`) and works in light/dark themes.
- Responsive behavior: left lockup uses `min-w-0` with `truncate` on the portal label; the wordmark stays `whitespace-nowrap`; the right control group stays `shrink-0` so theme/language/account controls remain usable without horizontal overflow. `AccountDropdown` already hides the display name on narrower screens and keeps the avatar and chevron accessible.

### Design decisions

- Extended `PortalHeader` with one minimal prop, `showBrand?: boolean`, defaulting to `portal === "customer"`. No new wrapper component or provider was added.
- Reused the existing `PawPrint` icon and wordmark palette rather than adding logo assets (none exist under `public/`).
- Customer brand link points to `/customer/pets`, the customer portal home, consistent with the audit finding in section 13 that CUSTOMER has no sidebar navigation.
- Kept the shared header shell and all right-side controls untouched so ADMIN/CLINIC_ADMIN behavior is preserved by construction.

### Shared components reused

- `components/layout/shared/AccountDropdown.tsx` (unchanged): avatar, desktop name, chevron, name/email, role badges, multi-role portal switching, profile, change password, logout.
- `components/layout/shared/ThemeToggle.tsx` (unchanged).
- `components/layout/shared/LanguageSwitcher.tsx` (unchanged).
- `components/layout/shared/PortalHeader.tsx` (minimal customer branding extension).

### Files modified

- `components/layout/shared/PortalHeader.tsx`: added `showBrand` prop and customer brand lockup; admin/clinic branch unchanged.
- `app/customer/layout.tsx`: async layout using `getTranslations("portal")`, passes `title={t("customer")}` and `showSidebar={false}`; no `SidebarProvider`.
- `components/layout/shared/PortalHeader.test.tsx`: recreated/updated tests covering customer branding without `SidebarProvider`, no `SidebarTrigger` for customer, admin and clinic-admin behavior unchanged, sidebar toggle behavior, and the provider guard.
- `components/layout/PublicHeader.test.tsx`: restored test coverage for guest/authenticated/shared header behavior.
- `docs/header-implement.md`: this section.

### Verification results (visual fix)

- `pnpm type-check`: pass, 0 errors.
- `pnpm lint`: pass, 0 errors; 4 pre-existing warnings outside header scope (`Footer.tsx`, `LoginForm.tsx`, `ClinicRegisterForm.tsx`, `features/roles/components/columns.tsx`).
- `pnpm test`: pass, 37 files / 334 tests (header suite: 22 tests across `PortalHeader`, `PublicHeader`, `AccountDropdown`, including the added clinic-admin header test).
- `pnpm build`: pass, 42 routes generated.
- No `SidebarProvider` was added to the customer layout; `app/admin/layout.tsx` and `app/clinic-admin/layout.tsx` still wrap their sidebar, `SidebarInset`, and `PortalHeader` in their existing `SidebarProvider`.
- Runtime visual QA in a real browser (desktop/tablet/mobile inspection) was not executed because no browser automation tooling is available in this environment; layout, markup, i18n, and provider behavior are covered by static inspection, tests, and production build.

## 15. Unify CUSTOMER and PUBLIC Headers Using the Shared/Public Header Design (Final)

### 15.1. Nguyên nhân gốc của sự không nhất quán trước đó

- `PublicHeader` (`app/(index)`, `app/(share)`) là thiết kế header của website: brand `PawPrint` + `PetCare` trên nền `bg-background`, thanh `sticky top-0`, cao `h-14`, `max-w-6xl`, border dưới và bóng nhẹ.
- CUSTOMER trước đó dùng `PortalHeader` (header kiểu portal/admin toolbar) rồi được thêm một brand lockup nhỏ riêng cho CUSTOMER. Cách này tạo ra hai ngôn ngữ thiết kế khác nhau cho cùng một website, không có điều hướng ngang CUSTOMER và không có notification đúng theo trạng thái xác thực.
- `PublicHeader` cũng chưa có điều hướng public/customer, chưa có mobile menu và bell cũ là nút tĩnh luôn hiển thị (kể cả với khách hoặc khi session đang khởi tạo).
- Một số component/header cũ (`CustomerHeader`, `Header`, `AdminHeader`, `ClinicAdminHeader`) còn sót lại không được sử dụng, gây trùng lặp và khó bảo trì.

### 15.2. Kiến trúc component cuối cùng

```
components/layout/
├── PublicHeader.tsx                  # Dùng chung cho PUBLIC (index/share) và CUSTOMER
└── shared/
    ├── PortalHeader.tsx              # Chỉ ADMIN và CLINIC_ADMIN (giữ nguyên sidebar trigger + title)
    ├── AccountDropdown.tsx           # Dùng chung: avatar, tên, email, role badge, portal switch, profile, logout
    ├── LanguageSwitcher.tsx          # Dùng chung: VI/EN bằng useLangStore + router.refresh()
    ├── ThemeToggle.tsx               # Dùng chung: next-themes light/dark
    └── NotificationBell.tsx          # Mới: bell dùng đúng style cũ, chỉ render khi authenticated
lib/
├── header-navigation.ts              # Nguồn duy nhất cho PUBLIC_NAV_ITEMS, CUSTOMER_NAV_ITEMS, active matching
└── portal.ts                         # availablePortals / getCurrentPortal (giữ nguyên)
```

- **Không có hai bản header giống nhau**: CUSTOMER dùng trực tiếp `<PublicHeader variant="customer" showGuestActions={false} />`; PUBLIC dùng `<PublicHeader />`; SHARE dùng `<PublicHeader showGuestActions={false} />`.
- **PUBLIC HEADER LÀ DESIGN AUTHORITY**: brand, chiều cao, border, background, typography, khoảng cách, responsive, light/dark và các control bên phải của `PublicHeader` được giữ nguyên làm chuẩn; CUSTOMER chỉ kế thừa đúng component này, không tạo thiết kế mới.
- Global nav bên phải/giữa dùng chung `AccountDropdown`, `ThemeToggle`, `LanguageSwitcher`, `NotificationBell`; không nhân bản logic.
- `PortalHeader` giờ chỉ còn cho ADMIN và CLINIC_ADMIN: vẫn có `SidebarTrigger`, divider và title như cũ. Đã bỏ nhánh brand CUSTOMER không còn sử dụng. ADMIN/CLINIC_ADMIN không bị ép dùng `PublicHeader`.
- CUSTOMER layout không có sidebar, không có `SidebarProvider`, không render `SidebarTrigger`; main content và route guards (`ServerAuthGate`, `ClientAuthGuard`, `CUSTOMER_ROLES`) giữ nguyên.

### 15.3. CUSTOMER sử dụng lại header PUBLIC như thế nào

`app/customer/layout.tsx` render:

```tsx
<PublicHeader variant="customer" showGuestActions={false} />
```

- `variant="customer"` giữ nguyên toàn bộ visual của `PublicHeader`: logo `PawPrint` + wordmark `PetCare`, link brand trỏ về `/customer/pets`, chiều cao `h-14`, `sticky`, `border-b`, `bg-background`, `shadow-sm`, `max-w-6xl`, cùng kích thước/spacing/typography.
- Không hiển thị subtitle "Customer Portal" hay logo nhỏ tách biệt; đây chính là header website.
- Vì CUSTOMER không có sidebar, điều hướng chính được render trực tiếp trong header (desktop ngang, mobile trong Sheet).
- Các control bên phải là đúng các shared component: `NotificationBell`, `ThemeToggle`, `LanguageSwitcher`, `AccountDropdown`.

### 15.4. Điều hướng CUSTOMER và route mapping

Nguồn duy nhất: `lib/header-navigation.ts` (`CUSTOMER_NAV_ITEMS`). Chỉ dùng các route thực tế đang tồn tại:

| Mục | Route | Key i18n | Ghi chú |
|---|---|---|---|
| Explore Clinics | `/clinics` | `index.cta.exploreClinics` | Route public hiện có trong `app/(index)/clinics` |
| My Pets | `/customer/pets` | `pets.title` | Có các route con `/customer/pets/[id]`, `/customer/pets/new`, `/customer/pets/[id]/edit` |
| My appointments | `/customer/appointments` | `visits.mine` | Có các route con `/customer/appointments/[id]`, `/customer/appointments/new` |

Không thêm `Medical Records` hay các route chưa tồn tại vào header CUSTOMER. Tất cả link CUSTOMER đều nằm trong vùng route đã được bảo vệ bởi `ServerAuthGate`/`ServerPageGuard`/`ClientAuthGuard` với `CUSTOMER_ROLES`; link `/clinics` là route public hợp lệ.

Active state: `isNavItemActive(pathname, href)` so khớp chính xác (trừ `/`) hoặc tiền tố `href + "/"`, nên các route lồng nhau như `/customer/pets/123/edit` vẫn highlight "My Pets". Link active có `aria-current="page"` và màu `text-primary` (desktop) / `bg-muted text-primary` (mobile).

PUBLIC nav items (`PUBLIC_NAV_ITEMS`): Home (`/`, `common.nav.home`) và Explore Clinics (`/clinics`, `index.cta.exploreClinics`). Khi hiển thị thêm customer nav, danh sách được gộp và dedupe theo `href` để `/clinics` không bị lặp.

### 15.5. PUBLIC/SHARE hiển thị CUSTOMER navigation theo vai trò

`PublicHeader` đọc trực tiếp từ `useAuthStore`:

```ts
const status = useAuthStore((s) => s.status);
const roles = useAuthStore((s) => s.roles);
const isCustomer = status === "authenticated" && hasCustomerRole(roles);
```

`hasCustomerRole` kiểm tra `roles.includes("CUSTOMER")` trên **toàn bộ mảng vai trò** (không dùng một vai trò chính duy nhất):

| Auth state | Roles | Customer nav |
|---|---|---|
| Guest/unauthenticated | — | Ẩn |
| Loading/initializing | bất kỳ | Ẩn (không flicker) |
| Authenticated | `CUSTOMER` | Hiện |
| Authenticated | `ADMIN` only | Ẩn |
| Authenticated | `CLINIC_ADMIN` only | Ẩn |
| Authenticated | `ADMIN + CUSTOMER` | Hiện |
| Authenticated | `CLINIC_ADMIN + CUSTOMER` | Hiện |
| Authenticated | `ADMIN + CLINIC_ADMIN` | Ẩn |
| Authenticated | `ADMIN + CLINIC_ADMIN + CUSTOMER` | Hiện |

- PUBLIC nav (Home, Explore Clinics) luôn được giữ; customer nav được bổ sung, không thay thế.
- Với `variant="customer"`, nav chỉ gồm customer nav và chỉ hiện khi `status === "authenticated"` + có role `CUSTOMER`.
- Store là nguồn duy nhất; khi login/logout/session thay đổi, component tự re-render theo `status` và `roles`, không tự fetch/infer auth riêng.

### 15.6. Notification bell phụ thuộc xác thực

`components/layout/shared/NotificationBell.tsx` tách đúng nút bell cũ (ghost, `size-10`, icon `Bell`, `aria-label`/`title` từ `index.notifications`) và thêm điều kiện:

```ts
if (status !== "authenticated") return null;
```

- Guest/unauthenticated: không render bell.
- Session đang `loading`: không render bell (không hiển thị chớp/auth flicker dù `roles` cũ còn trong store).
- Authenticated CUSTOMER/ADMIN/CLINIC_ADMIN: hiển thị bell với đúng style, accessibility label và vị trí cũ.
- Không tạo mock notification, không xây notification system mới, không thêm unread state giả; bell dùng lại đúng hành vi/button hiện có.
- `AccountDropdown` vẫn hiển thị `Skeleton` khi `status === "loading"` để tránh nháy guest actions; `PublicHeader` không render Login/Register khi đang loading.

### 15.7. Responsive navigation

- Desktop (`md+`): brand bên trái, nav ngang trong `<nav aria-label>` (public và customer theo role), action controls bên phải.
- Mobile (`< md`): nav desktop ẩn; nút menu (`Open navigation menu` / `Mở menu điều hướng`) mở `Sheet` bên phải chứa cùng danh sách nav (không lặp mục), đánh dấu active, click link sẽ đóng menu (`setMobileOpen(false)`).
- Các control `ThemeToggle`/`LanguageSwitcher` có prop `compact` chỉ dùng ở `PublicHeader` để thu gọn trên màn hình nhỏ (icon-only cho language), tránh tràn ngang; `PortalHeader` vẫn dùng mặc định nên giao diện ADMIN/CLINIC_ADMIN không đổi.
- Không thêm `SidebarTrigger`/`SidebarProvider` vào CUSTOMER hay PUBLIC/SHARE.
- Close button của Sheet có `aria-label` dịch qua `common.nav.close_menu`; nav có `common.nav.primary`; menu title `common.nav.menu`.

### 15.8. i18n

Các key mới bổ sung đồng thời ở `messages/en.json` và `messages/vi.json` trong `common.nav`:

- `primary`: Main navigation / Điều hướng chính
- `menu`: Menu / Menu
- `open_menu`: Open navigation menu / Mở menu điều hướng
- `close_menu`: Close navigation menu / Đóng menu điều hướng

Các label nav tái sử dụng key hiện có, không tạo key trùng nghĩa: `common.nav.home`, `index.cta.exploreClinics`, `pets.title`, `visits.mine`, `index.notifications`; theme/language dùng `common.theme.toggle` và `common.language.*`.

### 15.9. ADMIN / CLINIC_ADMIN regression protection

- `app/admin/layout.tsx` và `app/clinic-admin/layout.tsx` vẫn dùng `SidebarProvider` + sidebar riêng + `SidebarInset` + `<PortalHeader portal="admin|clinic-admin" title="Dashboard" />`.
- `PortalHeader` vẫn render `SidebarTrigger`, divider, title, `ThemeToggle`, `LanguageSwitcher`, divider, `AccountDropdown` như cũ; không có customer/public nav, không có `NotificationBell` mới.
- Không thay đổi `SidebarProvider` placement, portal switching, logout/session flow hay route guards.

### 15.10. Files changed (section 15)

New:
- `lib/header-navigation.ts`
- `components/layout/shared/NotificationBell.tsx`
- `components/layout/PublicHeader.test.tsx`
- `components/layout/CustomerLayout.test.tsx`
- `components/layout/shared/NotificationBell.test.tsx`
- `components/layout/shared/AccountDropdown.test.tsx`
- `components/layout/shared/PortalHeader.test.tsx`

Modified:
- `components/layout/PublicHeader.tsx` (variant public/customer, role-aware nav, mobile Sheet, compact controls, auth-gated bell)
- `app/customer/layout.tsx` (dùng `PublicHeader variant="customer"`, bỏ `PortalHeader`/getTranslations)
- `components/layout/shared/ThemeToggle.tsx`, `LanguageSwitcher.tsx` (thêm prop `compact` mặc định false)
- `components/layout/shared/PortalHeader.tsx` (chỉ ADMIN/CLINIC_ADMIN; bỏ nhánh brand CUSTOMER không dùng)
- `messages/en.json`, `messages/vi.json` (key accessibility nav)
- `docs/header-implement.md` (mục này)
- `vitest.config.mts` (đã bao gồm `components/layout/**/*.test.tsx`)

### 15.11. Verification results (section 15)

- `pnpm type-check`: pass, 0 errors.
- `pnpm lint`: pass, 0 errors (giữ các cảnh báo có sẵn ngoài phạm vi header nếu có).
- `pnpm test`: pass; 39 file / 344 test toàn bộ, trong đó 5 file header / 32 test mới bao phủ guest vs authenticated, multi-role, loading anti-flicker, notification bell, active nested route, mobile sheet, CustomerLayout không sidebar, i18n VI/EN, AccountDropdown và PortalHeader regression.
- `pnpm build`: pass, 42 route được generate.
- Giới hạn: không có browser automation/E2E thật trong môi trường này; visual responsive được kiểm chứng bằng class Tailwind, cấu trúc DOM và unit/integration tests (jsdom), cần QA thủ công trên thiết bị thật nếu muốn xác nhận pixel-perfect.

