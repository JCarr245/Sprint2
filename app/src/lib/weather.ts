export const WEATHER_TIMEOUT_MS = 5000;

/** Default house location: 1018 E Sinto Ave, Spokane, WA. */
export const DEFAULT_WEATHER_LOCATION = {
  address: "1018 E Sinto, Spokane, WA",
  label: "Spokane, WA",
  latitude: 47.6705412,
  longitude: -117.3945265,
} as const;

export interface GeocodedLocation {
  label: string;
  latitude: number;
  longitude: number;
}

export interface SavedHouseLocation extends GeocodedLocation {
  address: string;
}

/** Returns the localStorage key for a household's saved weather address. */
export function getHouseAddressStorageKey(householdId: string): string {
  return `houseflow_house_address_${householdId}`;
}

/** Reads a previously geocoded house address for a household from localStorage. */
export function readSavedHouseLocation(
  householdId: string
): SavedHouseLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      getHouseAddressStorageKey(householdId)
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      typeof parsed.address === "string" &&
      typeof parsed.label === "string" &&
      typeof parsed.latitude === "number" &&
      typeof parsed.longitude === "number"
    ) {
      return parsed as unknown as SavedHouseLocation;
    }
  } catch {
    // Ignore invalid storage entries cleanly.
  }
  return null;
}

/** Persists a geocoded house address for a household in localStorage. */
export function writeSavedHouseLocation(
  householdId: string,
  loc: SavedHouseLocation
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getHouseAddressStorageKey(householdId),
      JSON.stringify(loc)
    );
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export type GeocodeResult =
  | { ok: true; location: GeocodedLocation }
  | {
      ok: false;
      status: 404 | 503 | 504;
      code: "address_not_found" | "api_down" | "timeout";
      error: string;
    };

export function buildOpenMeteoUrl(
  latitude: number = DEFAULT_WEATHER_LOCATION.latitude,
  longitude: number = DEFAULT_WEATHER_LOCATION.longitude
): string {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: "temperature_2m",
    temperature_unit: "fahrenheit",
    timezone: "auto",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export const OPEN_METEO_URL = buildOpenMeteoUrl();

export type WeatherFailureCode = "api_down" | "timeout" | "unexpected_response";

export interface WeatherForecastPoint {
  time: string;
  temperature: number;
}

export interface WeatherSummary {
  currentTime: string;
  currentTemp: number;
  unit: string;
  todayMin: number;
  todayMax: number;
  upcoming: WeatherForecastPoint[];
  outdoorTip: string;
}

export type WeatherResult =
  | { ok: true; status: 200; data: WeatherSummary }
  | { ok: false; status: 502 | 503 | 504; code: WeatherFailureCode; error: string };

function buildOutdoorTip(
  currentTemp: number,
  todayMin: number,
  unit: string
): string {
  const freezingThreshold = unit.includes("F") ? 32 : 0;
  const chillyThreshold = unit.includes("F") ? 50 : 10;

  if (todayMin <= freezingThreshold || currentTemp <= freezingThreshold) {
    return "Freezing temps in the forecast — watch for icy steps when rolling trash bins out.";
  }
  if (currentTemp <= chillyThreshold) {
    return "Chilly outside — grab a jacket before heading out for trash or porch chores.";
  }
  return "Mild outdoor temps — good conditions for taking bins out or porch chores.";
}

function getCurrentLocalHourPrefix(nowMs: number, utcOffsetSeconds: number): string {
  return new Date(nowMs + utcOffsetSeconds * 1000).toISOString().slice(0, 13); // "YYYY-MM-DDTHH"
}

/** Validates Open-Meteo hourly JSON and returns only the fields HouseFlow needs. */
export function parseOpenMeteoPayload(
  raw: unknown,
  nowMs: number = Date.now()
): WeatherSummary | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.hourly !== "object" || record.hourly === null) return null;

  const hourly = record.hourly as Record<string, unknown>;
  const times = hourly.time;
  const temps = hourly.temperature_2m;

  if (
    !Array.isArray(times) ||
    !Array.isArray(temps) ||
    times.length === 0 ||
    times.length !== temps.length
  ) {
    return null;
  }

  for (let i = 0; i < times.length; i += 1) {
    if (typeof times[i] !== "string" || times[i].trim().length === 0) {
      return null;
    }
    if (typeof temps[i] !== "number" || !Number.isFinite(temps[i])) {
      return null;
    }
  }

  const typedTimes = times as string[];
  const typedTemps = temps as number[];

  let unit = "°F";
  if (typeof record.hourly_units === "object" && record.hourly_units !== null) {
    const unitsObj = record.hourly_units as Record<string, unknown>;
    if (typeof unitsObj.temperature_2m === "string" && unitsObj.temperature_2m.trim()) {
      unit = unitsObj.temperature_2m.trim();
    }
  }

  const utcOffsetSeconds =
    typeof record.utc_offset_seconds === "number" &&
    Number.isFinite(record.utc_offset_seconds)
      ? record.utc_offset_seconds
      : 0;

  const currentHourPrefix = getCurrentLocalHourPrefix(nowMs, utcOffsetSeconds);
  const foundIndex = typedTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  const currentIndex = foundIndex >= 0 ? foundIndex : 0;

  const dayPrefix = typedTimes[currentIndex].slice(0, 10);
  const dayTemps = typedTemps.filter((_, idx) =>
    typedTimes[idx].startsWith(dayPrefix)
  );
  const minTemp = Math.min(...(dayTemps.length > 0 ? dayTemps : typedTemps));
  const maxTemp = Math.max(...(dayTemps.length > 0 ? dayTemps : typedTemps));

  const upcoming: WeatherForecastPoint[] = [];
  for (
    let idx = currentIndex + 1;
    idx < Math.min(typedTimes.length, currentIndex + 4);
    idx += 1
  ) {
    upcoming.push({
      time: typedTimes[idx],
      temperature: Math.round(typedTemps[idx] * 10) / 10,
    });
  }

  const currentTemp = Math.round(typedTemps[currentIndex] * 10) / 10;
  const todayMin = Math.round(minTemp * 10) / 10;
  const todayMax = Math.round(maxTemp * 10) / 10;

  return {
    currentTime: typedTimes[currentIndex],
    currentTemp,
    unit,
    todayMin,
    todayMax,
    upcoming,
    outdoorTip: buildOutdoorTip(currentTemp, todayMin, unit),
  };
}

/**
 * Fetches hourly temperature from Open-Meteo on the server with a 5-second timeout
 * and structured error messages for API downtime, timeouts, and unexpected payloads.
 */
export async function fetchOutdoorWeather(
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = WEATHER_TIMEOUT_MS,
  nowMs: number = Date.now(),
  coordinates?: { latitude: number; longitude: number }
): Promise<WeatherResult> {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const url = coordinates
    ? buildOpenMeteoUrl(coordinates.latitude, coordinates.longitude)
    : OPEN_METEO_URL;

  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        status: 503,
        code: "api_down",
        error: "Weather service is currently unavailable. Please try again later.",
      };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return {
        ok: false,
        status: 502,
        code: "unexpected_response",
        error: "Weather service returned unexpected data. Please try again later.",
      };
    }

    const parsed = parseOpenMeteoPayload(payload, nowMs);
    if (!parsed) {
      return {
        ok: false,
        status: 502,
        code: "unexpected_response",
        error: "Weather service returned unexpected data. Please try again later.",
      };
    }

    return { ok: true, status: 200, data: parsed };
  } catch (err) {
    const isAbort =
      timedOut ||
      controller.signal.aborted ||
      (err instanceof Error && err.name === "AbortError");

    if (isAbort) {
      return {
        ok: false,
        status: 504,
        code: "timeout",
        error: "Weather service timed out after 5 seconds. Please try again.",
      };
    }

    return {
      ok: false,
      status: 503,
      code: "api_down",
      error: "Weather service is currently unavailable. Please try again later.",
    };
  } finally {
    clearTimeout(timer);
  }
}

const DIRECTION_EXPANSIONS: Record<string, string> = {
  n: "North",
  s: "South",
  e: "East",
  w: "West",
};

function normalizeAddressQuery(raw: string): string {
  return raw
    .trim()
    .replace(/\b(\d+\s+)(N|S|E|W)\b\.?/gi, (_, prefix: string, dir: string) => {
      const expanded = DIRECTION_EXPANSIONS[dir.toLowerCase()];
      return expanded ? `${prefix}${expanded}` : `${prefix}${dir}`;
    });
}

function formatNominatimLabel(item: Record<string, unknown>, fallback: string): string {
  const addr =
    typeof item.address === "object" && item.address !== null
      ? (item.address as Record<string, unknown>)
      : null;

  if (addr) {
    const city =
      (typeof addr.city === "string" && addr.city) ||
      (typeof addr.town === "string" && addr.town) ||
      (typeof addr.village === "string" && addr.village) ||
      (typeof addr.hamlet === "string" && addr.hamlet) ||
      (typeof addr.county === "string" && addr.county) ||
      "";
    const isoState =
      typeof addr["ISO3166-2-lvl4"] === "string" &&
      addr["ISO3166-2-lvl4"].startsWith("US-")
        ? addr["ISO3166-2-lvl4"].slice(3)
        : "";
    const region =
      isoState ||
      (typeof addr.state === "string" && addr.state) ||
      (typeof addr.country === "string" && addr.country) ||
      "";
    if (city && region) return `${city}, ${region}`;
    if (city) return city;
  }

  if (typeof item.display_name === "string" && item.display_name.trim()) {
    const parts = item.display_name.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) return `${parts[0]}, ${parts[1]}`;
    if (parts[0]) return parts[0];
  }

  return fallback;
}

/** Geocodes a street address, city, or ZIP code into latitude, longitude, and a short display label. */
export async function geocodeAddress(
  rawAddress: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = WEATHER_TIMEOUT_MS
): Promise<GeocodeResult> {
  const normalized = normalizeAddressQuery(rawAddress);
  if (!normalized) {
    return {
      ok: false,
      status: 404,
      code: "address_not_found",
      error: "Enter a house address, city, or ZIP code.",
    };
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const nominatimParams = new URLSearchParams({
      format: "json",
      limit: "1",
      addressdetails: "1",
      q: normalized,
    });
    const nominatimRes = await fetchImpl(
      `https://nominatim.openstreetmap.org/search?${nominatimParams.toString()}`,
      {
        headers: { "User-Agent": "HouseFlow/1.0" },
        signal: controller.signal,
        cache: "no-store",
      }
    );

    if (nominatimRes.ok) {
      const payload = (await nominatimRes.json()) as unknown;
      if (Array.isArray(payload) && payload.length > 0 && payload[0]) {
        const first = payload[0] as Record<string, unknown>;
        const latitude = Number(first.lat);
        const longitude = Number(first.lon);
        if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
          return {
            ok: true,
            location: {
              label: formatNominatimLabel(first, rawAddress.trim()),
              latitude,
              longitude,
            },
          };
        }
      }
    }

    // Fallback to Open-Meteo geocoding for city / ZIP queries
    const omParams = new URLSearchParams({
      name: normalized,
      count: "1",
      language: "en",
      format: "json",
    });
    const omRes = await fetchImpl(
      `https://geocoding-api.open-meteo.com/v1/search?${omParams.toString()}`,
      {
        signal: controller.signal,
        cache: "no-store",
      }
    );

    if (omRes.ok) {
      const omPayload = (await omRes.json()) as Record<string, unknown>;
      const results = omPayload.results;
      if (Array.isArray(results) && results.length > 0 && results[0]) {
        const first = results[0] as Record<string, unknown>;
        const latitude = Number(first.latitude);
        const longitude = Number(first.longitude);
        if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
          const name = typeof first.name === "string" ? first.name : rawAddress.trim();
          const admin1 = typeof first.admin1 === "string" ? first.admin1 : "";
          const label = admin1 ? `${name}, ${admin1}` : name;
          return { ok: true, location: { label, latitude, longitude } };
        }
      }
    }

    if (!nominatimRes.ok && !omRes.ok) {
      return {
        ok: false,
        status: 503,
        code: "api_down",
        error: "Address lookup service is currently unavailable. Please try again later.",
      };
    }

    return {
      ok: false,
      status: 404,
      code: "address_not_found",
      error: "Could not find that address. Try including city and state.",
    };
  } catch (err) {
    const isAbort =
      timedOut ||
      controller.signal.aborted ||
      (err instanceof Error && err.name === "AbortError");
    if (isAbort) {
      return {
        ok: false,
        status: 504,
        code: "timeout",
        error: "Address lookup timed out. Please try again.",
      };
    }
    return {
      ok: false,
      status: 503,
      code: "api_down",
      error: "Address lookup service is currently unavailable. Please try again later.",
    };
  } finally {
    clearTimeout(timer);
  }
}
