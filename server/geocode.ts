export type RegionEntry = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

/** 당근마켓 region dbId → 대표 좌표 (Geocoding API 미구독 시 fallback) */
export const REGIONS: RegionEntry[] = [
  { id: '6035', name: '역삼동', lat: 37.5012, lng: 127.0368 },
  { id: '6034', name: '역삼1동', lat: 37.4995, lng: 127.0345 },
  { id: '6036', name: '역삼2동', lat: 37.5035, lng: 127.0395 },
  { id: '386', name: '삼성동', lat: 37.5087, lng: 127.0632 },
  { id: '387', name: '삼성1동', lat: 37.5105, lng: 127.0610 },
  { id: '393', name: '대치동', lat: 37.4948, lng: 127.0618 },
  { id: '394', name: '대치1동', lat: 37.4925, lng: 127.0580 },
  { id: '395', name: '대치2동', lat: 37.4965, lng: 127.0650 },
  { id: '6128', name: '논현동', lat: 37.5116, lng: 127.0216 },
  { id: '6129', name: '논현1동', lat: 37.5130, lng: 127.0190 },
  { id: '6130', name: '논현2동', lat: 37.5095, lng: 127.0240 },
  { id: '6037', name: '도곡동', lat: 37.4885, lng: 127.0485 },
  { id: '6038', name: '개포동', lat: 37.4820, lng: 127.0550 },
  { id: '6039', name: '일원동', lat: 37.4750, lng: 127.0820 },
  { id: '6040', name: '수서동', lat: 37.4835, lng: 127.1010 },
  { id: '6041', name: '세곡동', lat: 37.4680, lng: 127.0980 },
  { id: '6042', name: '자곡동', lat: 37.4760, lng: 127.1050 },
  { id: '6043', name: '율현동', lat: 37.4700, lng: 127.1120 },
  { id: '6044', name: '청담동', lat: 37.5240, lng: 127.0470 },
  { id: '6045', name: '압구정동', lat: 37.5270, lng: 127.0280 },
  { id: '6046', name: '신사동', lat: 37.5190, lng: 127.0200 },
  { id: '6047', name: '반포동', lat: 37.5040, lng: 127.0020 },
  { id: '6048', name: '서초동', lat: 37.4830, lng: 127.0100 },
];

export const REGION_COORDS = Object.fromEntries(
  REGIONS.map((region) => [region.id, { lat: region.lat, lng: region.lng }]),
) as Record<string, { lat: number; lng: number }>;

export const DEFAULT_COORDS = { lat: 37.5012, lng: 127.042 } as const;

const geocodeCache = new Map<string, { lat: number; lng: number }>();

export type GeocodeResult = {
  lat: number;
  lng: number;
  source: 'api' | 'region-id' | 'default';
};

export type MapCoord = {
  lat: number;
  lng: number;
};

function toRad(value: number) {
  return (value * Math.PI) / 180;
}

export function getDistanceMeters(a: MapCoord, b: MapCoord) {
  const earthRadius = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}

export function findNearestRegion(lat: number, lng: number): RegionEntry {
  let nearest = REGIONS[0];
  let minDistance = Infinity;

  for (const region of REGIONS) {
    const distance = getDistanceMeters({ lat, lng }, region);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = region;
    }
  }

  return nearest;
}

export async function geocodeAddress(
  query: string,
  clientId?: string,
  clientSecret?: string,
  regionId?: string,
  fallback?: { lat: number; lng: number },
): Promise<GeocodeResult> {
  if (regionId && REGION_COORDS[regionId]) {
    return { ...REGION_COORDS[regionId], source: 'region-id' };
  }

  const cached = geocodeCache.get(query);
  if (cached) {
    return { ...cached, source: 'api' };
  }

  if (clientId && clientSecret && query.trim()) {
    try {
      const url = `https://naveropenapi.apigw.ntruss.com/map-geocode/v2/geocode?query=${encodeURIComponent(query)}`;
      const response = await fetch(url, {
        headers: {
          'X-NCP-APIGW-API-KEY-ID': clientId,
          'X-NCP-APIGW-API-KEY': clientSecret,
        },
      });

      if (response.ok) {
        const data = (await response.json()) as {
          addresses?: Array<{ x: string; y: string }>;
        };

        const address = data.addresses?.[0];
        if (address) {
          const coords = {
            lat: Number.parseFloat(address.y),
            lng: Number.parseFloat(address.x),
          };
          geocodeCache.set(query, coords);
          return { ...coords, source: 'api' };
        }
      }
    } catch {
      // fallback below
    }
  }

  if (fallback) {
    return { ...fallback, source: 'default' };
  }

  return { ...DEFAULT_COORDS, source: 'default' };
}

export function jitterCoordinates(
  lat: number,
  lng: number,
  index: number,
): { lat: number; lng: number } {
  const angle = ((index * 137.5) % 360) * (Math.PI / 180);
  const radius = 0.0007 * (1 + (index % 4) * 0.25);

  return {
    lat: lat + radius * Math.cos(angle),
    lng: lng + radius * Math.sin(angle),
  };
}

/** 지도 이동 후 재검색 버튼 표시 기준 (약 150m) */
export const MAP_MOVE_THRESHOLD_METERS = 150;
