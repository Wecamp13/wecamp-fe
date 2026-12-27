import { AxiosError, type AxiosAdapter } from "axios";
import { beforeEach, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import { getNotifications } from "./notification.api";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const failingAdapter: AxiosAdapter = async (config) => {
  throw new AxiosError("failed", undefined, config, null, {
    status: 404,
    statusText: "Not Found",
    data: { message: "Not found" },
    headers: {},
    config,
  });
};

beforeEach(() => {
  vi.mocked(toast.add).mockClear();
  axiosClient.defaults.adapter = failingAdapter;
});

it("shows the error toast by default", async () => {
  await expect(getNotifications({})).rejects.toMatchObject({ statusCode: 404 });
  expect(toast.add).toHaveBeenCalledOnce();
});

it("rejects without a toast when the caller asks for it", async () => {
  await expect(
    getNotifications({}, { skipErrorToast: true }),
  ).rejects.toMatchObject({ statusCode: 404 });
  expect(toast.add).not.toHaveBeenCalled();
});
