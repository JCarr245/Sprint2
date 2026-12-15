import { NextResponse } from "next/server";
import {
  WEATHER_TIMEOUT_MS,
  fetchOutdoorWeather,
  geocodeAddress,
} from "@/lib/weather";

export const dynamic = "force-dynamic";

function parseCoordinates(
  request: Request
):
  | {
      ok: true;
      address?: string;
      coordinates?: { latitude: number; longitude: number };
    }
  | { ok: false; error: string } {
  const { searchParams } = new URL(request.url);
  const rawAddress = searchParams.get("address");
  if (rawAddress !== null) {
    const trimmed = rawAddress.trim();
    if (!trimmed) {
      return { ok: false, error: "Address query parameter cannot be empty." };
    }
    return { ok: true, address: trimmed };
  }

  const rawLat = searchParams.get("lat");
  const rawLon = searchParams.get("lon");

  if (rawLat === null && rawLon === null) return { ok: true };
  if (rawLat === null || rawLon === null) {
    return {
      ok: false,
      error: "Both lat and lon query parameters are required.",
    };
  }

  const latitude = Number(rawLat);
  const longitude = Number(rawLon);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return { ok: false, error: "Invalid latitude or longitude coordinates." };
  }

  return { ok: true, coordinates: { latitude, longitude } };
}

/** Server-side weather proxy calling Open-Meteo (with optional address geocoding) and returning only needed fields. */
export async function GET(request: Request) {
  const parsed = parseCoordinates(request);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, code: "invalid_coordinates" },
      { status: 400 }
    );
  }

  let coordinates = parsed.coordinates;
  let resolvedLocation:
    | { label: string; latitude: number; longitude: number }
    | undefined;

  if (parsed.address) {
    const geo = await geocodeAddress(parsed.address);
    if (!geo.ok) {
      return NextResponse.json(
        { error: geo.error, code: geo.code },
        { status: geo.status }
      );
    }
    coordinates = {
      latitude: geo.location.latitude,
      longitude: geo.location.longitude,
    };
    resolvedLocation = geo.location;
  }

  const result = await fetchOutdoorWeather(
    fetch,
    WEATHER_TIMEOUT_MS,
    Date.now(),
    coordinates
  );
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: result.status }
    );
  }

  return NextResponse.json(
    resolvedLocation ? { ...result.data, resolvedLocation } : result.data,
    { status: 200 }
  );
}
