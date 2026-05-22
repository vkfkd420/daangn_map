import type { MapCoord } from './mapDistance';
import type { RegionBoundary } from '../types/map';

export function createCircleBoundary(center: MapCoord, radiusMeters = 750): MapCoord[] {
  const points = 48;
  const path: MapCoord[] = [];

  for (let i = 0; i < points; i += 1) {
    const angle = (i / points) * Math.PI * 2;
    const latOffset = (radiusMeters / 111_320) * Math.cos(angle);
    const lngOffset =
      (radiusMeters / (111_320 * Math.cos((center.lat * Math.PI) / 180))) * Math.sin(angle);

    path.push({
      lat: center.lat + latOffset,
      lng: center.lng + lngOffset,
    });
  }

  return path;
}

export function createPlaceholderBoundary(
  regionId: string,
  regionName: string,
  center: MapCoord,
): RegionBoundary {
  return {
    regionId,
    regionName,
    paths: [createCircleBoundary(center)],
  };
}
