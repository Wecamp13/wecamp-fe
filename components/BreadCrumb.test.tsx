import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/messages/vi.json";
import BreadCrumb from "./BreadCrumb";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string;
    children: ReactNode;
  }) => <a href={href}>{children}</a>,
}));

describe("BreadCrumb", () => {
  it("renders a navigable clinic services crumb and the current page", () => {
    render(
      <NextIntlClientProvider
        locale="vi"
        messages={messages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        <BreadCrumb
          items={[
            {
              text: "clinic_services",
              uri: "/admin/clinics/clinic-id/services",
            },
            { text: "clinic_service_details" },
          ]}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole("link", { name: "Trang chủ" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(
      screen.getByRole("link", { name: "Dịch vụ phòng khám" }),
    ).toHaveAttribute("href", "/admin/clinics/clinic-id/services");
    expect(
      screen.getByText("Chi tiết dịch vụ"),
    ).toHaveAttribute("aria-current", "page");
  });
});
