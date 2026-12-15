"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_WEATHER_LOCATION,
  GeocodedLocation,
  readSavedHouseLocation,
  SavedHouseLocation,
  WeatherSummary,
  writeSavedHouseLocation,
} from "@/lib/weather";

function formatHourLabel(isoHour: string): string {
  const timePart = isoHour.split("T")[1];
  if (!timePart) return isoHour;
  const [hourStr, minuteStr = "00"] = timePart.split(":");
  const hour24 = Number(hourStr);
  if (!Number.isInteger(hour24) || hour24 < 0 || hour24 > 23) return timePart;
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minuteStr} ${suffix}`;
}

function isWeatherSummary(value: unknown): value is WeatherSummary {
  if (typeof value !== "object" || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.currentTime === "string" &&
    typeof obj.currentTemp === "number" &&
    typeof obj.unit === "string" &&
    typeof obj.todayMin === "number" &&
    typeof obj.todayMax === "number" &&
    Array.isArray(obj.upcoming) &&
    typeof obj.outdoorTip === "string"
  );
}

function isResolvedLocation(value: unknown): value is GeocodedLocation {
  if (typeof value !== "object" || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.label === "string" &&
    typeof obj.latitude === "number" &&
    typeof obj.longitude === "number"
  );
}

interface WeatherCardProps {
  householdId?: string;
  locationLabel?: string;
  fallbackAddress?: string;
  onAddressChange?: (address: string) => void;
}

/** Compact Home-tab card displaying server-fetched hourly temperatures for a customizable house address. */
export default function WeatherCard({
  householdId = "default",
  locationLabel = DEFAULT_WEATHER_LOCATION.label,
  fallbackAddress,
  onAddressChange,
}: WeatherCardProps) {
  const [savedLocation, setSavedLocation] = useState<SavedHouseLocation | null>(
    () => readSavedHouseLocation(householdId)
  );
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressInput, setAddressInput] = useState(
    () =>
      readSavedHouseLocation(householdId)?.address ??
      fallbackAddress ??
      DEFAULT_WEATHER_LOCATION.address
  );
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const skipNextLoadRef = useRef(false);
  const initialHouseholdIdRef = useRef(householdId);

  useEffect(() => {
    if (initialHouseholdIdRef.current === householdId) return;
    initialHouseholdIdRef.current = householdId;
    const nextSaved = readSavedHouseLocation(householdId);
    setSavedLocation(nextSaved);
    setAddressInput(
      nextSaved?.address ?? fallbackAddress ?? DEFAULT_WEATHER_LOCATION.address
    );
  }, [householdId, fallbackAddress]);

  const fetchWeatherUrl = useCallback(
    async (url: string, pendingAddress?: string): Promise<boolean> => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(url, { cache: "no-store" });
        let body: unknown;
        try {
          body = await res.json();
        } catch {
          setErrorMsg(
            "Weather service returned unexpected data. Please try again later."
          );
          if (!pendingAddress) setWeather(null);
          return false;
        }

        if (!res.ok) {
          const msg =
            typeof body === "object" &&
            body !== null &&
            typeof (body as Record<string, unknown>).error === "string"
              ? ((body as Record<string, unknown>).error as string)
              : "Weather service is currently unavailable. Please try again later.";
          setErrorMsg(msg);
          if (!pendingAddress) setWeather(null);
          return false;
        }

        if (!isWeatherSummary(body)) {
          setErrorMsg(
            "Weather service returned unexpected data. Please try again later."
          );
          if (!pendingAddress) setWeather(null);
          return false;
        }

        setWeather(body);

        if (pendingAddress) {
          const resolved = (body as unknown as Record<string, unknown>)
            .resolvedLocation;
          if (isResolvedLocation(resolved)) {
            const nextSaved: SavedHouseLocation = {
              address: pendingAddress,
              label: resolved.label,
              latitude: resolved.latitude,
              longitude: resolved.longitude,
            };
            skipNextLoadRef.current = true;
            setSavedLocation(nextSaved);
            writeSavedHouseLocation(householdId, nextSaved);
            onAddressChange?.(nextSaved.address);
          }
        }
        return true;
      } catch {
        setErrorMsg(
          "Weather service is currently unavailable. Please try again later."
        );
        if (!pendingAddress) setWeather(null);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [householdId, onAddressChange]
  );

  const uncachedFallbackAddress =
    !savedLocation &&
    fallbackAddress &&
    fallbackAddress !== DEFAULT_WEATHER_LOCATION.address
      ? fallbackAddress
      : null;

  const loadWeather = useCallback(async () => {
    if (savedLocation) {
      await fetchWeatherUrl(
        `/api/weather?lat=${savedLocation.latitude}&lon=${savedLocation.longitude}`
      );
      return;
    }
    if (uncachedFallbackAddress) {
      await fetchWeatherUrl(
        `/api/weather?address=${encodeURIComponent(uncachedFallbackAddress)}`,
        uncachedFallbackAddress
      );
      return;
    }
    await fetchWeatherUrl("/api/weather");
  }, [fetchWeatherUrl, savedLocation, uncachedFallbackAddress]);

  useEffect(() => {
    if (skipNextLoadRef.current) {
      skipNextLoadRef.current = false;
      return;
    }
    void loadWeather();
  }, [loadWeather]);

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (!trimmed) {
      setErrorMsg("Enter a house address, city, or ZIP code.");
      return;
    }
    const ok = await fetchWeatherUrl(
      `/api/weather?address=${encodeURIComponent(trimmed)}`,
      trimmed
    );
    if (ok) {
      setEditingAddress(false);
    }
  }

  const activeLabel = savedLocation?.label ?? locationLabel;
  const activeAddress =
    savedLocation?.address ?? fallbackAddress ?? DEFAULT_WEATHER_LOCATION.address;

  return (
    <div
      aria-label="Outdoor weather"
      className="rounded-2xl border border-gray-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[13px] font-bold">Outdoor &amp; Trash Weather</h2>
          <p className="truncate text-[10px] text-gray-500 dark:text-slate-400">
            {activeLabel}
            {activeAddress ? ` · ${activeAddress}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setAddressInput(activeAddress);
              setErrorMsg(null);
              setEditingAddress((prev) => !prev);
            }}
            className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
          >
            {editingAddress ? "Cancel" : "Edit"}
          </button>
          <button
            type="button"
            onClick={() => void loadWeather()}
            disabled={loading}
            className="rounded-lg border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {editingAddress && (
        <form onSubmit={(e) => void handleSaveAddress(e)} className="mt-2.5 flex gap-1.5">
          <input
            type="text"
            aria-label="House address"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="e.g., 1018 E Sinto, Spokane, WA"
            className="flex-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-400 dark:text-teal-950"
          >
            Save
          </button>
        </form>
      )}

      {loading && !weather && !errorMsg && (
        <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
          Checking outdoor forecast...
        </p>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => void loadWeather()}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {weather && (
        <div className="mt-2 space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-teal-800 dark:text-teal-300">
              {weather.currentTemp}
              {weather.unit}
            </span>
            <span className="text-[11px] text-gray-500 dark:text-slate-400">
              Today: {weather.todayMin}
              {weather.unit} – {weather.todayMax}
              {weather.unit}
            </span>
          </div>

          <p className="text-[11px] text-gray-600 dark:text-slate-300">
            {weather.outdoorTip}
          </p>

          {weather.upcoming.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {weather.upcoming.map((pt) => (
                <span
                  key={pt.time}
                  className="rounded-lg bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700 dark:bg-slate-700 dark:text-slate-200"
                >
                  {formatHourLabel(pt.time)}: {pt.temperature}
                  {weather.unit}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
