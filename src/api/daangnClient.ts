import type { Product } from '../types/product';
import type { RegionBoundary } from '../types/map';

export type DaangnRegion = {
  id: string;
  name: string;
  depth1RegionName?: string;
  depth2RegionName?: string;
  depth3RegionName?: string;
};

export type SearchParams = {
  query?: string;
  regionId?: string;
  lat?: number;
  lng?: number;
};

export type SearchResult = {
  query: string;
  region: DaangnRegion;
  searchCenter: { lat: number; lng: number };
  count: number;
  products: Product[];
  error?: string;
};

export type RegionBoundaryParams = {
  regionId: string;
  regionName: string;
  guName?: string;
  cityName?: string;
  lat: number;
  lng: number;
};

export type RegionBoundaryResult = {
  region: {
    id: string;
    name: string;
    guName?: string;
    cityName?: string;
  };
  boundary: RegionBoundary | null;
};

export async function searchDaangnProducts(params: SearchParams): Promise<SearchResult> {
  const urlParams = new URLSearchParams();

  if (params.query?.trim()) {
    urlParams.set('q', params.query.trim());
  }
  if (params.regionId) {
    urlParams.set('regionId', params.regionId);
  }
  if (params.lat != null && params.lng != null) {
    urlParams.set('lat', String(params.lat));
    urlParams.set('lng', String(params.lng));
  }

  const response = await fetch(`/api/daangn/search?${urlParams.toString()}`);

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as SearchResult | null;
    throw new Error(data?.error ?? `검색 API 오류 (${response.status})`);
  }

  return (await response.json()) as SearchResult;
}

export async function fetchRegionBoundary(
  params: RegionBoundaryParams,
): Promise<RegionBoundaryResult> {
  const urlParams = new URLSearchParams({
    lat: String(params.lat),
    lng: String(params.lng),
    regionId: params.regionId,
    regionName: params.regionName,
  });

  if (params.guName) urlParams.set('guName', params.guName);
  if (params.cityName) urlParams.set('cityName', params.cityName);

  const response = await fetch(`/api/daangn/region-boundary?${urlParams.toString()}`);

  if (!response.ok) {
    throw new Error(`경계 API 오류 (${response.status})`);
  }

  return (await response.json()) as RegionBoundaryResult;
}

export async function fetchRegionBoundaryPreview(
  lat: number,
  lng: number,
): Promise<RegionBoundaryResult> {
  const urlParams = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
  });

  const response = await fetch(`/api/daangn/region-boundary?${urlParams.toString()}`);

  if (!response.ok) {
    throw new Error(`경계 미리보기 API 오류 (${response.status})`);
  }

  return (await response.json()) as RegionBoundaryResult;
}
