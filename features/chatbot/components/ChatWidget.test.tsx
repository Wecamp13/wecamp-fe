import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import { CHATBOT_SESSION_STORAGE_KEY } from "../hooks/use-chatbot";
import type {
  ChatbotRecommendation,
  ChatbotReply,
} from "../types/chatbot.types";
import { ChatWidget } from "./ChatWidget";

vi.mock("@/api/axios-client", () => ({
  default: { post: vi.fn() },
}));

const post = vi.mocked(axiosClient.post);

const recommendation: ChatbotRecommendation = {
  clinic: {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Sunrise Pet Clinic",
    description: "Full-service companion animal clinic",
    address: "18 Nguyen Hue, District 1",
    city: "Ho Chi Minh City",
    phone: "0901234567",
    email: "clinic@example.com",
    logo_url: null,
  },
  services: [
    {
      id: "20000000-0000-4000-8000-000000000006",
      name: "General Check-up",
      description: "Routine health check",
      symptoms: "Sốt, nôn",
      price: "200000.00",
      duration_minutes: 30,
    },
  ],
  reasons: ['Có dịch vụ "General Check-up" phù hợp với triệu chứng tiêu hoá'],
  score: 6,
  matched_on: "symptom",
};

const baseReply: ChatbotReply = {
  session_id: "session-1",
  reply: "Hello from the assistant",
  recommendations: [],
  meta: { tools_used: ["search_clinics"], degraded: false },
};

function envelope(data: ChatbotReply) {
  return { data: { code: 200, message: "Success", data } };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function show(locale: "en" | "vi" = "en") {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <ChatWidget />
    </NextIntlClientProvider>,
  );
}

function openWidget() {
  fireEvent.click(
    screen.getByRole("button", { name: en.chatbot.open }),
  );
  return screen.getByRole("dialog", { name: en.chatbot.title });
}

function typeAndSend(message: string) {
  const input = screen.getByRole("textbox", { name: en.chatbot.inputLabel });
  fireEvent.change(input, { target: { value: message } });
  fireEvent.click(screen.getByRole("button", { name: en.chatbot.send }));
}

beforeEach(() => {
  window.localStorage.clear();
  post.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("ChatWidget", () => {
  it("opens the popup from the floating launcher, shows disclaimer + starter prompts, and closes with the button or Escape", () => {
    show();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const dialog = openWidget();

    expect(within(dialog).getByText(en.chatbot.disclaimer)).toBeInTheDocument();
    expect(within(dialog).getByText(en.chatbot.welcome)).toBeInTheDocument();
    for (const suggestion of en.chatbot.suggestions) {
      expect(
        within(dialog).getByRole("button", { name: suggestion }),
      ).toBeInTheDocument();
    }
    expect(
      within(dialog).getByRole("button", { name: en.chatbot.send }),
    ).toBeDisabled();

    fireEvent.click(
      within(dialog).getByRole("button", { name: en.chatbot.close }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    openWidget();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: en.chatbot.open }),
    ).toBeInTheDocument();
  });

  it("renders Vietnamese labels and disclaimer from vi messages", () => {
    show("vi");

    fireEvent.click(
      screen.getByRole("button", { name: viMessages.chatbot.open }),
    );
    const dialog = screen.getByRole("dialog", {
      name: viMessages.chatbot.title,
    });

    expect(
      within(dialog).getByText(viMessages.chatbot.disclaimer),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: viMessages.chatbot.send }),
    ).toBeDisabled();
  });

  it("sends the active Vietnamese locale with the chat request", async () => {
    post.mockResolvedValue(envelope(baseReply));
    show("vi");

    fireEvent.click(
      screen.getByRole("button", { name: viMessages.chatbot.open }),
    );
    const input = screen.getByRole("textbox", {
      name: viMessages.chatbot.inputLabel,
    });
    fireEvent.change(input, { target: { value: "My dog is vomiting" } });
    fireEvent.click(
      screen.getByRole("button", { name: viMessages.chatbot.send }),
    );

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post.mock.calls[0][1]).toMatchObject({
      message: "My dog is vomiting",
      locale: "vi",
    });
  });

  it("sends a message, saves the session id, and renders a clinic recommendation card with a detail link", async () => {
    post.mockResolvedValue(
      envelope({
        ...baseReply,
        reply: "Sunrise Pet Clinic looks suitable.",
        recommendations: [recommendation],
      }),
    );
    show();
    openWidget();

    typeAndSend("  My dog is vomiting  ");

    expect(
      await screen.findByText("Sunrise Pet Clinic looks suitable."),
    ).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      "/api/chatbot/chat",
      { message: "My dog is vomiting", locale: "en" },
      {
        signal: expect.any(AbortSignal),
        skipAuth: true,
        skipErrorToast: true,
        timeout: 60_000,
      },
    );
    expect(screen.getByText("My dog is vomiting")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: en.chatbot.inputLabel }),
    ).toHaveValue("");
    expect(
      window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY),
    ).toBe("session-1");

    const card = screen.getByRole("article");
    expect(
      within(card).getByRole("heading", { name: "Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("18 Nguyen Hue, District 1, Ho Chi Minh City"),
    ).toBeInTheDocument();
    expect(within(card).getByText("0901234567")).toBeInTheDocument();
    expect(
      within(card).getByText(recommendation.reasons[0]),
    ).toBeInTheDocument();
    expect(within(card).getByText("General Check-up")).toBeInTheDocument();
    expect(within(card).getByText(/200,000/)).toBeInTheDocument();
    expect(within(card).getByText("30 min")).toBeInTheDocument();
    expect(
      within(card).getByText("Symptoms: Sốt, nôn"),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("link", {
        name: "View clinic Sunrise Pet Clinic",
      }),
    ).toHaveAttribute(
      "href",
      `/clinics/${recommendation.clinic.id}`,
    );
  });

  it("reuses the stored session id, sends starter prompts, and shows fallback + general check-up indicators", async () => {
    window.localStorage.setItem(
      CHATBOT_SESSION_STORAGE_KEY,
      "stored-session",
    );
    post.mockResolvedValue(
      envelope({
        session_id: "stored-session",
        reply: "Fallback reply",
        recommendations: [
          {
            ...recommendation,
            matched_on: "general_checkup",
            reasons: [],
          },
        ],
        meta: { tools_used: ["recommend_clinics"], degraded: true },
      }),
    );
    show();
    openWidget();

    fireEvent.click(
      screen.getByRole("button", { name: en.chatbot.suggestions[0] }),
    );

    expect(await screen.findByText("Fallback reply")).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith(
      "/api/chatbot/chat",
      {
        message: en.chatbot.suggestions[0],
        session_id: "stored-session",
        locale: "en",
      },
      expect.objectContaining({ skipAuth: true, skipErrorToast: true }),
    );
    expect(screen.getByText(en.chatbot.degraded)).toBeInTheDocument();
    expect(
      screen.getByText(en.chatbot.clinicCard.generalCheckup),
    ).toBeInTheDocument();
  });

  it("renders assistant markdown as formatted text instead of raw symbols", async () => {
    const markdownReply = [
      "**Sunrise Pet Clinic** phù hợp với triệu chứng của bé.",
      "",
      "- Địa chỉ: 18 Nguyễn Huệ, Quận 1",
      "- Dịch vụ: **Khám tổng quát** — 200.000 ₫",
      "",
      "Xem thêm [tại đây](https://example.com/clinic).",
    ].join("\n");
    post.mockResolvedValue(envelope({ ...baseReply, reply: markdownReply }));
    show();
    openWidget();
    typeAndSend("Tư vấn phòng khám");

    const clinicName = await screen.findByText("Sunrise Pet Clinic");
    expect(clinicName.tagName).toBe("STRONG");

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Địa chỉ: 18 Nguyễn Huệ, Quận 1");
    expect(items[1]).toHaveTextContent("Dịch vụ: Khám tổng quát — 200.000 ₫");
    expect(screen.getByText("Khám tổng quát").tagName).toBe("STRONG");

    const link = screen.getByRole("link", { name: "tại đây" });
    expect(link).toHaveAttribute("href", "https://example.com/clinic");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("dialog").textContent).not.toContain("**");
  });

  it("sends on Enter and leaves Shift+Enter for a new line", async () => {
    post.mockResolvedValue(envelope(baseReply));
    show();
    openWidget();

    const input = screen.getByRole("textbox", {
      name: en.chatbot.inputLabel,
    });
    fireEvent.change(input, { target: { value: "Line one" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(post).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post.mock.calls[0][1]).toEqual({
      message: "Line one",
      locale: "en",
    });
  });

  it.each([
    [409, en.chatbot.errors.busy],
    [429, en.chatbot.errors.rateLimited],
    [400, en.chatbot.errors.invalid],
    [503, en.chatbot.errors.unavailable],
    [500, en.chatbot.errors.generic],
  ] as const)(
    "maps HTTP %i to a friendly error while keeping the user message",
    async (status, message) => {
      post.mockRejectedValue(new ApiError("server error", status));
      show();
      openWidget();

      typeAndSend("Will fail");

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
      expect(screen.getByText("Will fail")).toBeInTheDocument();
      expect(
        screen.getByRole("textbox", { name: en.chatbot.inputLabel }),
      ).toBeEnabled();
      expect(
        screen.getByRole("button", { name: en.chatbot.send }),
      ).toBeDisabled();
    },
  );

  it("clears the conversation and stored session id when starting a new conversation", async () => {
    post.mockResolvedValueOnce(
      envelope({ ...baseReply, reply: "First reply" }),
    );
    show();
    openWidget();

    typeAndSend("First question");
    expect(await screen.findByText("First reply")).toBeInTheDocument();
    expect(
      window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY),
    ).toBe("session-1");

    fireEvent.click(
      screen.getByRole("button", { name: en.chatbot.reset }),
    );

    expect(screen.queryByText("First reply")).not.toBeInTheDocument();
    expect(screen.queryByText("First question")).not.toBeInTheDocument();
    expect(
      window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY),
    ).toBeNull();
    expect(screen.getByText(en.chatbot.welcome)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: en.chatbot.suggestions[0] }),
    ).toBeInTheDocument();

    post.mockResolvedValueOnce(
      envelope({
        ...baseReply,
        session_id: "session-2",
        reply: "Second reply",
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: en.chatbot.suggestions[0] }),
    );

    expect(await screen.findByText("Second reply")).toBeInTheDocument();
    expect(post).toHaveBeenLastCalledWith(
      "/api/chatbot/chat",
      { message: en.chatbot.suggestions[0], locale: "en" },
      expect.objectContaining({ skipAuth: true, skipErrorToast: true }),
    );
    expect(
      window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY),
    ).toBe("session-2");
  });

  it("ignores an in-flight reply after resetting and accepts a fresh message", async () => {
    const firstRequest = deferred<ReturnType<typeof envelope>>();
    post.mockReturnValueOnce(firstRequest.promise);
    show();
    openWidget();

    typeAndSend("Old question");

    expect(
      screen.getByRole("status", { name: en.chatbot.thinking }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: en.chatbot.inputLabel }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: en.chatbot.reset }),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: en.chatbot.inputLabel }),
    ).toBeEnabled();

    await act(async () => {
      firstRequest.resolve(
        envelope({
          ...baseReply,
          session_id: "stale-session",
          reply: "Stale reply",
        }),
      );
      await firstRequest.promise;
    });

    expect(screen.queryByText("Stale reply")).not.toBeInTheDocument();
    expect(
      window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY),
    ).toBeNull();

    post.mockResolvedValueOnce(
      envelope({
        ...baseReply,
        session_id: "fresh-session",
        reply: "Fresh reply",
      }),
    );
    typeAndSend("New question");

    expect(await screen.findByText("Fresh reply")).toBeInTheDocument();
    expect(screen.queryByText("Stale reply")).not.toBeInTheDocument();
    expect(
      window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY),
    ).toBe("fresh-session");
  });

  it("anchors the start of a new assistant reply at the top of the scroll area instead of scrolling to the bottom", async () => {
    const reply = deferred<ReturnType<typeof envelope>>();
    post.mockReturnValueOnce(reply.promise);
    show();
    openWidget();

    const scrollArea = screen.getByRole("log").parentElement;
    expect(scrollArea).toBeInstanceOf(HTMLDivElement);
    if (!(scrollArea instanceof HTMLDivElement)) return;

    const scrollHeight = 1200;
    const clientHeight = 500;
    let scrollTop = 0;

    Object.defineProperty(scrollArea, "scrollHeight", {
      configurable: true,
      get: () => scrollHeight,
    });
    Object.defineProperty(scrollArea, "clientHeight", {
      configurable: true,
      get: () => clientHeight,
    });
    Object.defineProperty(scrollArea, "scrollTop", {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = Math.max(
          0,
          Math.min(value, scrollHeight - clientHeight),
        );
      },
    });

    const createRect = (top: number): DOMRect =>
      ({
        top,
        bottom: top + 40,
        left: 0,
        right: 360,
        width: 360,
        height: 40,
        x: 0,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this === scrollArea) return createRect(100);

        const contentTop = this.dataset.chatbotMessageId?.startsWith(
          "assistant-",
        )
          ? 600
          : 0;

        return createRect(100 + contentTop - scrollTop);
      });

    try {
      typeAndSend("Long question");
      await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(scrollTop).toBe(scrollHeight - clientHeight),
      );

      await act(async () => {
        reply.resolve(
          envelope({
            ...baseReply,
            reply: "A long assistant answer",
          }),
        );
        await reply.promise;
      });

      expect(
        await screen.findByText("A long assistant answer"),
      ).toBeInTheDocument();
      await waitFor(() => expect(scrollTop).toBe(600 - 8));
      expect(scrollTop).not.toBe(scrollHeight - clientHeight);
    } finally {
      rectSpy.mockRestore();
    }
  });
});
