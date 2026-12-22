export interface MockClinic {
  id: string;
  name: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const MOCK_CLINICS: MockClinic[] = [
  {
    id: "f3a8c1d2-6e47-4b91-9c05-8d2e7a4b6f10",
    name: "Sunrise Pet Clinic",
    description:
      "A modern full-service veterinary clinic dedicated to providing comprehensive healthcare for companion animals. Our experienced veterinarians offer wellness examinations, vaccinations, diagnostics, and surgical procedures in a friendly environment.",
    phone: "0901234567",
    email: "hello@sunrisepet.example",
    address: "18 Nguyen Hue, District 1",
    city: "Ho Chi Minh City",
    latitude: 10.7769,
    longitude: 106.7009,
    logo_url:
      "https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?w=512&h=512&fit=crop",
    is_active: true,
    created_at: "2026-12-22T07:57:29.546Z",
    updated_at: "2026-12-22T07:57:29.546Z",
  },
  {
    id: "2d9e5b70-1c84-4a63-b7f2-6e0a9c3d5814",
    name: "Riverside Animal Care",
    description:
      "A compassionate animal healthcare center offering personalized veterinary services for dogs, cats, and other small animals. We focus on preventive medicine, early diagnosis, and long-term pet wellness.",
    phone: "0902345678",
    email: "contact@riversidepet.example",
    address: "25 Ton Duc Thang, District 1",
    city: "Ho Chi Minh City",
    latitude: 10.7798,
    longitude: 106.7052,
    logo_url:
      "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=512&h=512&fit=crop",
    is_active: true,
    created_at: "2026-12-22T07:57:29.546Z",
    updated_at: "2026-12-22T07:57:29.546Z",
  },
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Happy Paws Veterinary Hospital",
    description:
      "A professional veterinary hospital providing advanced medical treatment and surgical care. Our team combines modern veterinary equipment with a gentle approach to ensure every pet receives the attention they deserve.",
    phone: "0903456789",
    email: "support@happypaws.example",
    address: "120 Vo Van Tan, District 3",
    city: "Ho Chi Minh City",
    latitude: 10.7756,
    longitude: 106.6895,
    logo_url:
      "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=512&h=512&fit=crop",
    is_active: true,
    created_at: "2026-12-22T07:57:29.546Z",
    updated_at: "2026-12-22T07:57:29.546Z",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Pawfect Veterinary Center",
    description:
      "A welcoming veterinary center specializing in preventive healthcare, dermatology, and pet grooming. We believe every pet deserves a healthy and comfortable life through quality medical services.",
    phone: "0904567890",
    email: "hello@pawfect.example",
    address: "56 Nguyen Dinh Chieu, District 3",
    city: "Ho Chi Minh City",
    latitude: 10.7852,
    longitude: 106.6921,
    logo_url:
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=512&h=512&fit=crop",
    is_active: true,
    created_at: "2026-12-22T07:57:29.546Z",
    updated_at: "2026-12-22T07:57:29.546Z",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Greenfield Pet Healthcare",
    description:
      "A family-friendly veterinary practice focused on holistic pet wellness and compassionate healthcare. From routine checkups to nutritional consultation, we help pet owners make better decisions for their companions.",
    phone: "0905678901",
    email: "care@greenfieldpet.example",
    address: "88 Phan Xich Long, Phu Nhuan District",
    city: "Ho Chi Minh City",
    latitude: 10.8005,
    longitude: 106.6818,
    logo_url:
      "https://images.unsplash.com/photo-1576201836106-db1758fd1c97?w=512&h=512&fit=crop",
    is_active: true,
    created_at: "2026-12-22T07:57:29.546Z",
    updated_at: "2026-12-22T07:57:29.546Z",
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    name: "Blue Cross Animal Clinic",
    description:
      "A dedicated veterinary clinic providing comprehensive healthcare for pets of all ages. Our services include pediatric care, senior pet wellness, laboratory diagnostics, and personalized treatment plans.",
    phone: "0906789012",
    email: "info@bluecrosspet.example",
    address: "210 Cach Mang Thang 8, District 10",
    city: "Ho Chi Minh City",
    latitude: 10.7725,
    longitude: 106.6768,
    logo_url:
      "https://images.unsplash.com/photo-1551717743-49959800b1f6?w=512&h=512&fit=crop",
    is_active: true,
    created_at: "2026-12-22T07:57:29.546Z",
    updated_at: "2026-12-22T07:57:29.546Z",
  },
];
