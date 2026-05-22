import type { MapCoord } from './geocode';
import { lookupAdminRegion } from './adminBoundaryStore';

export type RegionBoundary = {
  regionId: string;
  regionName: string;
  guName?: string;
  cityName?: string;
  paths: MapCoord[][];
  approximate?: boolean;
};

const regionBoundaryCache = new Map<string, RegionBoundary>();

function boundaryCacheKey(options: {
  regionId: string;
  guName?: string;
  center?: MapCoord;
}) {
  const gu = options.guName ?? '';
  const lat = options.center?.lat.toFixed(4) ?? '';
  const lng = options.center?.lng.toFixed(4) ?? '';
  return `${options.regionId}|${gu}|${lat}|${lng}`;
}

export async function fetchRegionBoundary(options: {
  regionId: string;
  regionName: string;
  guName?: string;
  cityName?: string;
  center?: MapCoord;
}): Promise<RegionBoundary | null> {
  const regionCacheKey = boundaryCacheKey(options);
  const cachedRegion = regionBoundaryCache.get(regionCacheKey);
  if (cachedRegion) {
    return cachedRegion;
  }

  const adminRegion = lookupAdminRegion({
    center: options.center,
    regionName: options.regionName,
    guName: options.guName,
    cityName: options.cityName,
  });

  if (!adminRegion?.paths[0]?.length) {
    return null;
  }

  const boundary: RegionBoundary = {
    regionId: options.regionId,
    regionName: adminRegion.regionName,
    guName: adminRegion.guName,
    cityName: adminRegion.cityName,
    paths: adminRegion.paths,
  };

  regionBoundaryCache.set(regionCacheKey, boundary);
  return boundary;
}
