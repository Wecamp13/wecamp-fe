import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";

vi.mock("next/dynamic", () => ({
  default: () =>
    function ClientMapViewMock({
      mapUnavailableMessage,
    }: {
      mapUnavailableMessage?: string;
    }) {
      return <div>{mapUnavailableMessage ?? "map"}</div>;
    },
}));

import ClinicLocationPicker from "./ClinicLocationPicker";

function show(
  props: Partial<ComponentProps<typeof ClinicLocationPicker>> = {},
) {
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ClinicLocationPicker
        latitude={undefined}
        longitude={undefined}
        onChange={() => {}}
        {...props}
      />
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
});

describe("ClinicLocationPicker", () => {
  it("keeps the clinic-register copy when labels are omitted", () => {
    show();

    expect(screen.getByText("Clinic location")).toBeInTheDocument();
    expect(
      screen.getByText("Select your clinic location on the map."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Click on the map to select your clinic location."),
    ).toBeInTheDocument();
  });

  it("shows selected coordinates as read-only values", () => {
    show({
      latitude: 10.75,
      longitude: 106.7,
      labels: {
        label: "Clinic location",
        description: "Select the clinic location on the map.",
        clickToSelect: "Click on the map to select the clinic location.",
        mapUnavailable: "Map unavailable",
        disabled: "Disabled",
        latitude: "Latitude",
        longitude: "Longitude",
      },
    });

    expect(screen.getByText("Latitude: 10.750000")).toBeInTheDocument();
    expect(screen.getByText("Longitude: 106.700000")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
