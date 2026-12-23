import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import enMessages from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import NotFoundPage from "./NotFoundPage";

const { back } = vi.hoisted(() => ({ back: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back }),
}));

afterEach(() => {
  cleanup();
  back.mockReset();
});

describe("NotFoundPage", () => {
  it("renders the Vietnamese 404 content with home and back actions", () => {
    render(
      <NextIntlClientProvider
        locale="vi"
        messages={viMessages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        <NotFoundPage />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Ối! Không tìm thấy trang",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Có vẻ như trang bạn đang tìm kiếm đã đi lạc. Hãy quay lại để tiếp tục khám phá PetCare nhé!",
      ),
    ).toBeInTheDocument();

    const homeLink = screen.getByRole("link", { name: "Về trang chủ" });
    expect(homeLink).toHaveAttribute("href", "/");

    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("renders the English 404 content", () => {
    render(
      <NextIntlClientProvider
        locale="en"
        messages={enMessages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        <NotFoundPage />
      </NextIntlClientProvider>,
    );

    expect(
      screen.getByRole("heading", { name: "Oops! Page not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "It looks like the page you're looking for has wandered off. Head back and keep exploring PetCare!",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("button", { name: "Go back" })).toBeInTheDocument();
  });
});
