import type { RegionEntry } from './geocode';

export type ResolvedRegion = RegionEntry & {
  guName?: string;
  cityName?: string;
};

const DAANGN_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const OSM_UA = 'daangn-map/1.0 (local dev; contact: local)';

type DaangnRegionNode = {
  regionId: number;
  regionName: string;
  depth: number;
  childrenRegion?: DaangnRegionNode[];
};

type DaangnSiblingRegion = {
  id: number;
  name: string;
};

type OsmAddress = {
  suburb?: string;
  borough?: string;
  city_district?: string;
  county?: string;
  quarter?: string;
  neighbourhood?: string;
  city?: string;
};

const guRegionIdByName = new Map<string, string>();
const siblingRegionsByGuId = new Map<string, DaangnSiblingRegion[]>();
const coordRegionCache = new Map<string, ResolvedRegion>();

let guRegionMapPromise: Promise<Map<string, string>> | null = null;

function cacheKey(lat: number, lng: number) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

function normalizeDongName(name: string) {
  return name.replace(/제/g, '').replace(/\s/g, '').toLowerCase();
}

function parseRemixContext(html: string) {
  const match = html.match(/window\.__remixContext = (\{.*?\});<\/script>/s);
  if (!match) {
    throw new Error('당근마켓 페이지 데이터를 찾을 수 없습니다.');
  }

  return JSON.parse(match[1]) as {
    state?: {
      loaderData?: Record<string, unknown>;
    };
  };
}

function getBuySellLoaderData(html: string) {
  const context = parseRemixContext(html);
  const loaderData = context.state?.loaderData ?? {};
  const entry = loaderData['routes/kr.buy-sell._index'];

  if (!entry || typeof entry !== 'object') {
    throw new Error('당근마켓 검색 페이지 데이터를 찾을 수 없습니다.');
  }

  return entry as {
    regionFilterOptions?: {
      region?: DaangnSiblingRegion;
      siblingRegions?: DaangnSiblingRegion[];
    };
  };
}

async function fetchDaangnHtml(url: string) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': DAANGN_UA,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'ko-KR,ko;q=0.9',
    },
  });

  if (!response.ok) {
    throw new Error(`당근마켓 요청 실패 (${response.status})`);
  }

  return response.text();
}

async function loadGuRegionMap() {
  if (guRegionMapPromise) {
    return guRegionMapPromise;
  }

  guRegionMapPromise = (async () => {
    if (guRegionIdByName.size > 0) {
      return guRegionIdByName;
    }

    const html = await fetchDaangnHtml('https://www.daangn.com/kr/regions/');
    const context = parseRemixContext(html);
    const regionsPage = context.state?.loaderData?.['routes/kr.regions._index'] as
      | { allRegions?: DaangnRegionNode[] }
      | undefined;

    for (const province of regionsPage?.allRegions ?? []) {
      for (const gu of province.childrenRegion ?? []) {
        guRegionIdByName.set(gu.regionName, String(gu.regionId));
      }
    }

    return guRegionIdByName;
  })();

  return guRegionMapPromise;
}

async function loadSiblingRegions(guRegionId: string) {
  const cached = siblingRegionsByGuId.get(guRegionId);
  if (cached) {
    return cached;
  }

  const html = await fetchDaangnHtml(
    `https://www.daangn.com/kr/buy-sell/?in=${encodeURIComponent(guRegionId)}`,
  );
  const loaderData = getBuySellLoaderData(html);
  const siblings = loaderData.regionFilterOptions?.siblingRegions ?? [];
  const current = loaderData.regionFilterOptions?.region;

  const regions = [...siblings];
  if (current && !regions.some((region) => region.id === current.id)) {
    regions.push(current);
  }

  siblingRegionsByGuId.set(guRegionId, regions);
  return regions;
}

function findGuRegionId(
  guMap: Map<string, string>,
  guName?: string,
  cityName?: string,
) {
  if (!guName) return undefined;

  const direct = guMap.get(guName);
  if (direct) return direct;

  const normalizedGu = guName.replace(/\s/g, '');
  for (const [name, id] of guMap.entries()) {
    if (name.replace(/\s/g, '') === normalizedGu) {
      return id;
    }
  }

  if (cityName && !guName.endsWith('구') && !guName.endsWith('군') && !guName.endsWith('시')) {
    return guMap.get(`${cityName} ${guName}`) ?? guMap.get(`${cityName}${guName}`);
  }

  return undefined;
}

function matchDongRegion(
  candidates: string[],
  siblings: DaangnSiblingRegion[],
): DaangnSiblingRegion | undefined {
  const normalizedCandidates = candidates
    .map((name) => normalizeDongName(name))
    .filter(Boolean);

  for (const candidate of normalizedCandidates) {
    const exact = siblings.find((region) => normalizeDongName(region.name) === candidate);
    if (exact) return exact;
  }

  for (const candidate of normalizedCandidates) {
    const partial = siblings.find((region) => {
      const normalized = normalizeDongName(region.name);
      return normalized.includes(candidate) || candidate.includes(normalized);
    });
    if (partial) return partial;
  }

  return undefined;
}

async function reverseGeocodeAddress(lat: number, lng: number): Promise<OsmAddress> {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('format', 'json');
  url.searchParams.set('accept-language', 'ko');

  const response = await fetch(url, {
    headers: { 'User-Agent': OSM_UA },
  });

  if (!response.ok) {
    return {};
  }

  const data = (await response.json()) as { address?: OsmAddress };
  return data.address ?? {};
}

export async function resolveRegionFromCoords(
  lat: number,
  lng: number,
): Promise<ResolvedRegion> {
  const key = cacheKey(lat, lng);
  const cached = coordRegionCache.get(key);
  if (cached) {
    return cached;
  }

  const address = await reverseGeocodeAddress(lat, lng);
  const guName = address.borough ?? address.city_district ?? address.county;
  const cityName = address.city;
  const dongCandidates = [
    address.suburb,
    address.neighbourhood,
    address.quarter,
  ].filter((value): value is string => Boolean(value));

  const guMap = await loadGuRegionMap();
  const guRegionId = findGuRegionId(guMap, guName, address.city);

  if (!guRegionId) {
    const fallback: ResolvedRegion = {
      id: '6035',
      name: '역삼동',
      lat,
      lng,
      guName,
      cityName,
    };
    coordRegionCache.set(key, fallback);
    return fallback;
  }

  const siblings = await loadSiblingRegions(guRegionId);
  const matched = matchDongRegion(dongCandidates, siblings);
  const resolved: ResolvedRegion = matched
    ? {
        id: String(matched.id),
        name: matched.name,
        lat,
        lng,
        guName,
        cityName,
      }
    : {
        id: guRegionId,
        name: guName ?? '선택 지역',
        lat,
        lng,
        guName,
        cityName,
      };

  coordRegionCache.set(key, resolved);
  return resolved;
}
