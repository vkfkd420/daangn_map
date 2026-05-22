export type MapCoord = {
  lat: number;
  lng: number;
};

/** 지도 이동 후 재검색 버튼 표시 기준 (약 150m) */
export const MAP_MOVE_THRESHOLD_METERS = 150;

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

export function hasMovedMap(a: MapCoord, b: MapCoord, threshold = MAP_MOVE_THRESHOLD_METERS) {
  return getDistanceMeters(a, b) >= threshold;
}
