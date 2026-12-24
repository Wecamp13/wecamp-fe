import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Activity, StrictMode } from "react";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_CARTO_API_KEY = "test-key";
});

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

import ClientMapView from "./ClientMapView";

function renderMap(mode: "visible" | "hidden", strict = false) {
  const view = (
    <Activity mode={mode}>
      <ClientMapView latitude={undefined} longitude={undefined} onChange={() => {}} />
    </Activity>
  );

  return render(strict ? <StrictMode>{view}</StrictMode> : view);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ClientMapView lifecycle", () => {
  it("survives Activity hide/show cycles in Strict Mode without errors or duplicate maps", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    const { rerender } = renderMap("visible", true);

    expect(consoleError).not.toHaveBeenCalled();
    expect(document.querySelectorAll(".leaflet-container")).toHaveLength(1);

    for (let i = 0; i < 5; i += 1) {
      rerender(
        <StrictMode>
          <Activity mode="hidden">
            <ClientMapView
              latitude={undefined}
              longitude={undefined}
              onChange={() => {}}
            />
          </Activity>
        </StrictMode>,
      );

      const hiddenContainer = document.querySelector(".leaflet-container");
      expect(hiddenContainer).not.toBeNull();
      expect(
        (hiddenContainer as HTMLElement & { _leaflet_id?: number })._leaflet_id,
      ).toBeUndefined();

      rerender(
        <StrictMode>
          <Activity mode="visible">
            <ClientMapView
              latitude={undefined}
              longitude={undefined}
              onChange={() => {}}
            />
          </Activity>
        </StrictMode>,
      );

      expect(consoleError).not.toHaveBeenCalled();
      expect(document.querySelectorAll(".leaflet-container")).toHaveLength(1);
      expect(
        (document.querySelector(".leaflet-container") as HTMLElement & {
          _leaflet_id?: number;
        })._leaflet_id,
      ).toBeDefined();
    }
  });

  it("renders a marker for the selected coordinates and restores it after hide/show", () => {
    const onChange = vi.fn();
    const view = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <ClientMapView latitude={10.7769} longitude={106.7009} onChange={onChange} />
      </Activity>
    );

    const { rerender } = render(view("visible"));

    expect(document.querySelectorAll(".leaflet-marker-icon")).toHaveLength(1);

    rerender(view("hidden"));
    expect(document.querySelectorAll(".leaflet-marker-icon")).toHaveLength(0);

    rerender(view("visible"));
    expect(document.querySelectorAll(".leaflet-container")).toHaveLength(1);
    expect(document.querySelectorAll(".leaflet-marker-icon")).toHaveLength(1);
  });
});
