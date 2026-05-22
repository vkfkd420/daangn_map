import { osmFetch } from './osmClient';

export type ReverseGeocodeAddress = {
  suburb?: string;
  borough?: string;
  city_district?: string;
  county?: string;
  quarter?: string;
  neighbourhood?: string;
  city?: string;
};

const reverseCache = new Map<string, ReverseGeocodeAddress>();

function cacheKey(lat: number, lng: number) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

async function reverseGeocodeWithOsm(lat: number, lng: number): Promise<ReverseGeocodeAddress | null> {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('format', 'json');
  url.searchParams.set('accept-language', 'ko');

  const response = await osmFetch(url.toString());

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as { address?: ReverseGeocodeAddress };
  return data.address ?? null;
}

type BigDataCloudResponse = {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  localityInfo?: {
    administrative?: Array<{ name: string; adminLevel: number }>;
  };
};

async function reverseGeocodeWithBigDataCloud(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeAddress | null> {
  const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lng));
  url.searchParams.set('localityLanguage', 'ko');

  try {
    const response = await fetch(url.toString());

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as BigDataCloudResponse;
    const admin = data.localityInfo?.administrative ?? [];
    const gu = admin.find((entry) => entry.adminLevel === 6)?.name;
    const dong =
      data.locality ??
      admin
        .filter((entry) => entry.adminLevel >= 8)
        .sort((a, b) => b.adminLevel - a.adminLevel)[0]?.name;

    if (!gu && !dong) {
      return null;
    }

    return {
      city: data.city ?? data.principalSubdivision,
      borough: gu,
      suburb: dong,
    };
  } catch {
    return null;
  }
}

export async function reverseGeocodeAddress(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeAddress> {
  const key = cacheKey(lat, lng);
  const cached = reverseCache.get(key);
  if (cached) {
    return cached;
  }

  const osmAddress = await reverseGeocodeWithOsm(lat, lng);
  if (osmAddress && (osmAddress.borough || osmAddress.suburb || osmAddress.city)) {
    reverseCache.set(key, osmAddress);
    return osmAddress;
  }

  const fallbackAddress = await reverseGeocodeWithBigDataCloud(lat, lng);
  if (fallbackAddress) {
    reverseCache.set(key, fallbackAddress);
    return fallbackAddress;
  }

  return {};
}
