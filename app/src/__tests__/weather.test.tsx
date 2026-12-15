import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/weather/route";
import WeatherCard from "@/components/WeatherCard";
import {
  DEFAULT_WEATHER_LOCATION,
  OPEN_METEO_URL,
  WEATHER_TIMEOUT_MS,
  buildOpenMeteoUrl,
  fetchOutdoorWeather,
  geocodeAddress,
} from "@/lib/weather";

const SAMPLE_OPEN_METEO_RESPONSE = {
  latitude: DEFAULT_WEATHER_LOCATION.latitude,
  longitude: DEFAULT_WEATHER_LOCATION.longitude,
  generationtime_ms: 0.25,
  utc_offset_seconds: -28800,
  timezone: "America/Los_Angeles",
  timezone_abbreviation: "GMT-8",
  elevation: 583.0,
  hourly_units: { time: "iso8601", temperature_2m: "°F" },
  hourly: {
    time: [
      "2026-12-15T12:00",
      "2026-12-15T13:00",
      "2026-12-15T14:00",
      "2026-12-15T15:00",
      "2026-12-15T16:00",
    ],
    temperature_2m: [39.1, 41.5, 42.2, 41.7, 40.0],
  },
};

describe("Open-Meteo server API route and WeatherCard", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("calls the Spokane Fahrenheit Open-Meteo URL and returns only the needed fields", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe(OPEN_METEO_URL);
      expect(String(input)).toContain("latitude=47.6705412");
      expect(String(input)).toContain("longitude=-117.3945265");
      expect(String(input)).toContain("temperature_unit=fahrenheit");
      expect(String(input)).toContain("timezone=auto");
      return new Response(JSON.stringify(SAMPLE_OPEN_METEO_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    // 2026-12-15T12:15 PST (GMT-8) = 2026-12-15T20:15:00Z
    const nowMs = Date.parse("2026-12-15T20:15:00Z");
    const result = await fetchOutdoorWeather(mockFetch, WEATHER_TIMEOUT_MS, nowMs);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data).toEqual({
      currentTime: "2026-12-15T12:00",
      currentTemp: 39.1,
      unit: "°F",
      todayMin: 39.1,
      todayMax: 42.2,
      upcoming: [
        { time: "2026-12-15T13:00", temperature: 41.5 },
        { time: "2026-12-15T14:00", temperature: 42.2 },
        { time: "2026-12-15T15:00", temperature: 41.7 },
      ],
      outdoorTip:
        "Chilly outside — grab a jacket before heading out for trash or porch chores.",
    });
    expect("latitude" in result.data).toBe(false);
    expect("elevation" in result.data).toBe(false);
  });

  it("supports custom coordinates on GET /api/weather and rejects invalid ones", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ...SAMPLE_OPEN_METEO_RESPONSE,
          hourly: {
            time: ["2026-12-15T12:00", "2026-12-15T13:00"],
            temperature_2m: [31.4, 33.2],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await GET(
      new Request("http://localhost:3000/api/weather?lat=47.6588&lon=-117.426")
    );
    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledWith(
      buildOpenMeteoUrl(47.6588, -117.426),
      expect.objectContaining({ cache: "no-store" })
    );
    const body = (await res.json()) as { outdoorTip: string };
    expect(body.outdoorTip).toContain("Freezing temps");

    const badRes = await GET(
      new Request("http://localhost:3000/api/weather?lat=999&lon=-117.4")
    );
    expect(badRes.status).toBe(400);
  });

  it("returns a clear error from GET /api/weather when the API is down", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(
      new TypeError("connect ECONNREFUSED")
    );

    const res = await GET(new Request("http://localhost:3000/api/weather"));
    const json = (await res.json()) as { error: string; code: string };

    expect(res.status).toBe(503);
    expect(json.code).toBe("api_down");
    expect(json.error).toBe(
      "Weather service is currently unavailable. Please try again later."
    );
  });

  it("times out after 5 seconds when Open-Meteo is slow", async () => {
    expect(WEATHER_TIMEOUT_MS).toBe(5000);
    vi.useFakeTimers();

    const slowFetch = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const abortErr = new Error("The operation was aborted");
            abortErr.name = "AbortError";
            reject(abortErr);
          });
        })
    ) as unknown as typeof fetch;

    const promise = fetchOutdoorWeather(slowFetch, WEATHER_TIMEOUT_MS);
    await vi.advanceTimersByTimeAsync(WEATHER_TIMEOUT_MS);
    const result = await promise;

    expect(result).toEqual({
      ok: false,
      status: 504,
      code: "timeout",
      error: "Weather service timed out after 5 seconds. Please try again.",
    });
  });

  it("returns a clear error when Open-Meteo returns unexpected data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ unexpected: true, hourly: { time: ["bad"] } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const res = await GET(new Request("http://localhost:3000/api/weather"));
    const json = (await res.json()) as { error: string; code: string };

    expect(res.status).toBe(502);
    expect(json.code).toBe("unexpected_response");
    expect(json.error).toBe(
      "Weather service returned unexpected data. Please try again later."
    );
  });

  it("renders Fahrenheit weather in WeatherCard and shows clear error messages with Retry on failures", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: "Weather service timed out after 5 seconds. Please try again.",
            code: "timeout",
          }),
          { status: 504, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            currentTime: "2026-12-15T12:00",
            currentTemp: 39.1,
            unit: "°F",
            todayMin: 39.1,
            todayMax: 42.2,
            upcoming: [{ time: "2026-12-15T13:00", temperature: 41.5 }],
            outdoorTip:
              "Chilly outside — grab a jacket before heading out for trash or porch chores.",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    render(<WeatherCard />);

    expect(
      await screen.findByText(
        "Weather service timed out after 5 seconds. Please try again."
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText(/Spokane, WA/)).toBeInTheDocument();
    expect(await screen.findByText("39.1°F")).toBeInTheDocument();
    expect(screen.getByText(/Today: 39.1°F – 42.2°F/)).toBeInTheDocument();
    expect(screen.getByText("1:00 PM: 41.5°F")).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("geocodes a custom house address and serves weather for that location via GET /api/weather?address=...", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              lat: "47.6062",
              lon: "-122.3321",
              address: {
                city: "Seattle",
                "ISO3166-2-lvl4": "US-WA",
              },
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...SAMPLE_OPEN_METEO_RESPONSE,
            hourly: {
              time: ["2026-12-15T12:00", "2026-12-15T13:00"],
              temperature_2m: [48.2, 50.0],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const res = await GET(
      new Request("http://localhost:3000/api/weather?address=Seattle%2C%20WA")
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      currentTemp: number;
      resolvedLocation: { label: string; latitude: number; longitude: number };
    };
    expect(json.resolvedLocation).toEqual({
      label: "Seattle, WA",
      latitude: 47.6062,
      longitude: -122.3321,
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      buildOpenMeteoUrl(47.6062, -122.3321),
      expect.objectContaining({ cache: "no-store" })
    );

    // Also verifies directional normalization when geocoding street addresses
    const mockDirFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("q") ?? url.searchParams.get("name")).toContain(
        "1018 East Sinto"
      );
      return new Response(
        JSON.stringify(
          url.hostname.includes("nominatim") ? [] : { results: [] }
        ),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }) as unknown as typeof fetch;
    const missing = await geocodeAddress("1018 E Sinto, Spokane, WA", mockDirFetch);
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.status).toBe(404);
    }
  });

  it("lets the user customize the house address on WeatherCard and saves it", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            currentTime: "2026-12-15T12:00",
            currentTemp: 39.1,
            unit: "°F",
            todayMin: 39.1,
            todayMax: 42.2,
            upcoming: [{ time: "2026-12-15T13:00", temperature: 41.5 }],
            outdoorTip:
              "Chilly outside — grab a jacket before heading out for trash or porch chores.",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            currentTime: "2026-12-15T12:00",
            currentTemp: 52.4,
            unit: "°F",
            todayMin: 46.0,
            todayMax: 55.1,
            upcoming: [{ time: "2026-12-15T13:00", temperature: 53.8 }],
            outdoorTip:
              "Mild outdoor temps — good conditions for taking bins out or porch chores.",
            resolvedLocation: {
              label: "Portland, OR",
              latitude: 45.5152,
              longitude: -122.6784,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    render(<WeatherCard householdId="house-test" />);
    expect(await screen.findByText("39.1°F")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("House address"), {
      target: { value: "Portland, OR" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("52.4°F")).toBeInTheDocument();
    expect(screen.getByText(/Portland, OR/)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenLastCalledWith(
      "/api/weather?address=Portland%2C%20OR",
      expect.objectContaining({ cache: "no-store" })
    );
    expect(
      JSON.parse(
        window.localStorage.getItem("houseflow_house_address_house-test") ?? "{}"
      )
    ).toEqual({
      address: "Portland, OR",
      label: "Portland, OR",
      latitude: 45.5152,
      longitude: -122.6784,
    });
  });
});
