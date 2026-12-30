# Tiêu chuẩn giao diện tiêu đề và mô tả trang

## 1. Phạm vi kiểm tra (Scope of audit)

Đã kiểm tra toàn bộ các trang trong `app/` và các thành phần tính năng (`features/`) để định vị các phần tử tiêu đề (`<h1>`) và mô tả (`<p>`) cấp trang, bao gồm các nhóm route và vai trò sau:

- **ADMIN** (`app/admin/`, `features/.../admin/...`)
- **CLINIC_ADMIN** (`app/clinic-admin/`, `features/.../clinic-admin/...`)
- **CUSTOMER** (`app/customer/`, `features/pets/...`, `features/appointments/...`)
- **Trang công khai** (`app/(index)/`, `features/clinics/components/public/...`, `features/landing/...`, `features/auth/...`, `features/not-found/...`)
- **Trang chung đã xác thực** (`app/(share)/`, `features/profile/...`, `features/notifications/...`)

Các phần tử heading cấp section, tiêu đề card, tiêu đề dialog, tiêu đề bảng và các heading cấp thấp hơn **không được can thiệp**.

## 2. Tiêu chuẩn được áp dụng

### Tiêu đề trang
```tsx
<h1 className="text-xl font-bold text-primary sm:text-2xl">
  {t("title")}
</h1>
```
- Mobile: `text-xl`; Desktop (`sm` trở lên): `text-2xl`.
- Trọng độ: `font-bold`; Màu: `text-primary` (token theme).
- Semantic HTML: duy nhất một `h1` cấp trang.

### Mô tả trang
```tsx
<p className="mt-1 text-sm text-muted-foreground">
  {t("description")}
</p>
```
- Kích thước: `text-sm`; Màu: `text-muted-foreground`; Khoảng cách trên: `mt-1`.
- Giữ mô tả nằm dưới tiêu đề, ngắt dòng tự nhiên.

### Bố cục header mặc định (khi có tiêu đề, mô tả và vùng tác vụ tùy chọn)
```tsx
<header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
  <div>
    <h1 className="text-xl font-bold text-primary sm:text-2xl">{t("title")}</h1>
    <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
  </div>
  {/* các hành động tùy chọn */}
</header>
```
- Mobile: xếp theo chiều dọc; Desktop: tiêu đề/mô tả bên trái, hành động bên phải.
- `gap-4`, `sm:items-start`, `sm:justify-between`; `shrink-0` cho vùng hành động khi thích hợp.
- Trang không có hành động: không thêm wrapper rỗng hay phần tử bố cục không cần thiết.

## 3. Thành phần dùng lại

Không có thành phần `PageHeader` / `PageTitle` / `PageDescription` dùng chung nào tồn tại trong dự án (grep không trả về kết quả). Pattern gần nhất là `SendPageLayout` trong `features/notifications/components/SendPageLayout.tsx`, nhưng chỉ được hạn sử dụng trong tính năng thông báo. Do đó, **không tạo abstraction mới** mà trực tiếp chuẩn hóa markup hiện có ở từng trang, giảm thiểu sự phức tạp và tránh thay đổi không liên quan.

## 4. Trang/thành phần đã sửa đổi

### ADMIN
| File | Thay đổi tiêu đề | Thay đổi mô tả |
|------|------------------|----------------|
| `features/vaccinations/components/VaccinationListPage.tsx` | `text-2xl font-bold text-primary` → `text-xl font-bold text-primary sm:text-2xl` | — (không có mô tả) |
| `features/vaccinations/components/VaccinationDetailsPage.tsx` | `text-2xl font-bold text-primary sm:text-3xl` → `text-xl font-bold text-primary sm:text-2xl` | — (không có mô tả) |

### CUSTOMER
| File | Thay đổi tiêu đề | Thay đổi mô tả |
|------|------------------|----------------|
| `features/pets/components/PetEditor.tsx` | Nhánh customer `text-[2rem] leading-10 font-bold` → `text-xl font-bold text-primary sm:text-2xl` (gộp với nhánh admin đã chuẩn) | `text-sm leading-5 text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |
| `features/pets/components/PetRegistrationForm.tsx` | `text-[2rem] leading-10 font-bold` → `text-xl font-bold text-primary sm:text-2xl` | `text-sm leading-[21px] text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |
| `features/pets/components/PetDetails.tsx` | `text-[2rem] leading-10 font-bold` → `text-xl font-bold text-primary sm:text-2xl` | `leading-[25px] text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |
| `features/appointments/components/AppointmentForm.tsx` | `text-3xl font-semibold` → `text-xl font-bold text-primary sm:text-2xl` | `text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |

### CUSTOMER / ADMIN (pet chi tiết)
| File | Thay đổi tiêu đề | Thay đổi mô tả |
|------|------------------|----------------|
| `features/pets/components/admin/AdminPetDetails.tsx` | đã chuẩn (giữ nguyên) | `text-sm text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |

### Shared authenticated (profile)
| File | Thay đổi tiêu đề | Thay đổi mô tả |
|------|------------------|----------------|
| `features/profile/components/ProfileViewPage.tsx` | `text-3xl font-bold text-foreground` → `text-xl font-bold text-primary sm:text-2xl` | `mt-2 text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |
| `features/profile/components/UpdateProfilePage.tsx` | `text-3xl font-bold text-foreground` → `text-xl font-bold text-primary sm:text-2xl` | `mt-2 text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |
| `features/profile/components/ChangePasswordPage.tsx` | `text-3xl font-bold text-foreground` → `text-xl font-bold text-primary sm:text-2xl` | `mt-2 text-muted-foreground` → `mt-1 text-sm text-muted-foreground` |

### Shared authenticated (thông báo)
| File | Thay đổi tiêu đề | Thay đổi mô tả |
|------|------------------|----------------|
| `features/notifications/components/NotificationCenter.tsx` | Nhánh customer `text-[2rem] leading-10 font-bold` → `text-xl font-bold text-primary sm:text-2xl` | đã chuẩn (giữ nguyên) |

### Shared authenticated (dashboard)
| File | Thay đổi tiêu đề | Thay đổi mô tả |
|------|------------------|----------------|
| `features/dashboard/components/DashboardOverview.tsx` | đã chuẩn (giữ nguyên) | `mt-1 max-w-2xl text-sm text-muted-foreground` → `mt-1 text-sm text-muted-foreground` (bỏ `max-w-2xl` để khớp chính xác tiêu chuẩn) |

### Trang đã chuẩn trước đó (không cần sửa)
Dưới đây là trang đã tuân thủ tiêu chuẩn, giữ nguyên:
- `features/users/components/UserListPage.tsx`, `CreateUserPage.tsx`, `UpdateUserPage.tsx`
- `features/clinics/components/admin/{AdminClinicListPage,AdminClinicCreatePage,AdminClinicEditPage,AdminClinicAdminsPage}.tsx`
- `features/clinics/components/clinic-admin/{ClinicAdminClinicListPage,ClinicAdminClinicEditPage}.tsx`
- `features/clinics/components/admin/AdminClinicCreatePage.tsx` … (các trang clinicas admin/clinic-admin khác)
- `features/medical-records/components/{MedicalRecordListPage,MedicalRecordDetailPage,AppointmentMedicalRecordDetail}.tsx`
- `features/prescriptions/components/{PrescriptionListPage,PrescriptionDetailPage}.tsx`
- `features/roles/components/RoleListPage.tsx`
- `features/notifications/components/SendPageLayout.tsx`
- `features/pets/components/admin/AdminPetListPage.tsx`
- `features/appointments/components/Appointments.tsx`
- `app/clinic-admin/clinics/[clinicId]/services/page.tsx` (tiêu đề chuẩn)

## 5. Thay đổi bố cục header và hành vi responsive

- Không có wrapper `<header>` mới nào được thêm vào trang không có hành động (tuân thủ nguyên tắc "không thêm phần tử bố cục không cần thiết").
- Các trang đã có cấu trúc header chuẩn (`UserListPage`, `DashboardOverview`, `Appointments`, `AdminClinicListPage`, v.v.) được giữ nguyên.
- `NotificationCenter`, `UpdateProfilePage`, `PetDetails` giữ wrapper hành động hiện có; chỉ đồng bộ className tiêu đề/mô tả.
- Responsive (`sm:flex-row sm:items-start sm:justify-between`, `gap-4`) đã được giữ ở những trang có wrapper tương ứng; các trang chỉ có tiêu đề/mô tả không action thì không ép cấu trúc hai cột.

## 6. Kết quả ESLint và TypeScript

- `pnpm eslint` trên các file đã sửa: **đạt** (không lỗi/cảnh báo).
- `pnpm type-check` (`tsc --noEmit`): **đạt** (không lỗi type).
- Test: một số thất bại đã tồn tại trước đó trong `DashboardOverview.test.tsx` (test nhạy cảm ngày tháng, môi trường) và `SendNotificationForm.test.tsx` (TestTimeoutError) — **không liên quan** đến thay đổi className của task này (không test nào kiểm tra lớp CSS đã sửa).

## 7. Trang được giữ nguyên theo chủ đích

Các trang sau **không được sửa** vì sử dụng ngôn ngữ thiết kế marketing/ công khai khác nhau (`text-foreground`, `tracking-tight`, `text-balance`, cỡ chữ lớn hơn, `mt-5`, v.v.), không phải mẫu portal tiêu đề+mô tả. Sửa chúng sẽ là thiết kế lại thành phần không liên quan:

- `features/landing/components/HeroSection.tsx` (trang chủ)
- `features/clinics/components/public/ClinicPublicPage.tsx`, `ClinicPublicList.tsx`
- `features/clinics/components/ClinicDetailsPage.tsx`, `ClinicServicePage.tsx`
- `features/clinics/components/ClinicDiscoveryPage.tsx`
- `features/clinics/components/clinic-register/ClinicRegisterIntro.tsx`
- `features/not-found/components/NotFoundPage.tsx`
- `features/auth/components/LoginForm.tsx`, `RegisterForm.tsx`, `LoginPage.tsx`, `RegisterPage.tsx` (trang xác thực công khai)

Ngoài ra, không thêm bản dịch mới và không thay đổi khóa dịch / nội dung đã dịch hiện có, đảm bảo EN/VI và chế độ sáng/tối vẫn hoạt động qua token theme hiện tại.

## 8. Kết luận

Tất cả tiêu đề cấp trang trong phạm vi portal đã tuân thủ `text-xl font-bold text-primary sm:text-2xl`; tất cả mô tả cấp trang đã tuân thủ `mt-1 text-sm text-muted-foreground`. Khoảng cách và căn chỉnh header nhất quán, hành vi responsive giữ nguyên, các hành động trang, breadcrumbs, tabs, bộ lọc và nội dung trang vẫn ở vị trí đúng. Không thay đổi chức năng hay logic nghiệp vụ liên quan.
