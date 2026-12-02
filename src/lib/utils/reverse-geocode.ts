export interface NominatimAddress {
  city?: string;
  town?: string;
  municipality?: string;
  village?: string;
  suburb?: string;
  province?: string;
  state?: string;
  county?: string;
  region?: string;
}

const MAX_CACHE_ENTRIES = 500;
const geocodeCache = new Map<string, string | null>();

export function formatReverseGeocodeAddress(
  address?: NominatimAddress | null,
  displayName?: string | null,
): string | null {
  if (address) {
    const locality =
      address.city ||
      address.town ||
      address.municipality ||
      address.village ||
      address.suburb;
    const province =
      address.province ||
      address.state ||
      address.county ||
      address.region;
    const parts = [locality, province]
      .map((p) => p?.trim())
      .filter((p): p is string => Boolean(p));
    const unique = parts.filter(
      (part, i) => parts.findIndex((x) => x.toLowerCase() === part.toLowerCase()) === i,
    );
    if (unique.length > 0) return unique.join(", ");
  }
  if (displayName) {
    const short = displayName
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(", ");
    return short || null;
  }
  return null;
}

export async function reverseGeocodeLocation(lat: number, lng: number): Promise<string | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  if (geocodeCache.has(cacheKey)) return geocodeCache.get(cacheKey) ?? null;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=14&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "egamesbnsph/1.0 (https://egamesbnsph.com)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { address?: NominatimAddress; display_name?: string };
    const label = formatReverseGeocodeAddress(data.address, data.display_name);
    if (geocodeCache.size >= MAX_CACHE_ENTRIES) geocodeCache.clear();
    geocodeCache.set(cacheKey, label);
    return label;
  } catch {
    return null;
  }
}
