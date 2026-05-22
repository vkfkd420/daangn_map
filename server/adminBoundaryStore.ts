import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MapCoord } from './geocode';

type GeoJsonPolygon = {
  type: 'Polygon';
  coordinates: number[][][];
};

type GeoJsonMultiPolygon = {
  type: 'MultiPolygon';
  coordinates: number[][][][];
};

type HangjeongFeature = {
  type: 'Feature';
  properties: {
    adm_nm: string;
    sggnm: string;
    sidonm: string;
    sgg: string;
  };
  geometry: GeoJsonPolygon | GeoJsonMultiPolygon;
};

type LegalFeature = {
  type: 'Feature';
  properties: {
    EMD_CD: string;
    EMD_KOR_NM: string;
  };
  geometry: GeoJsonPolygon | GeoJsonMultiPolygon;
};

type GeoJsonCollection<T> = {
  type: 'FeatureCollection';
  features: T[];
};

export type AdminRegionLookup = {
  regionName: string;
  guName: string;
  cityName: string;
  paths: MapCoord[][];
  source: 'hangjeong' | 'legal';
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');

let hangjeongFeatures: HangjeongFeature[] | null = null;
let legalFeatures: LegalFeature[] | null = null;
let guCodeByName = new Map<string, string>();

function normalizeGu(name?: string) {
  if (!name) return '';
  return name.replace(/\s/g, '').replace(/(특별시|광역시|특별자치시|특별자치도|시|군|구)$/u, '').toLowerCase();
}

export function normalizeDongName(name: string) {
  return name
    .replace(/제제(?=\d)/gu, '제')
    .replace(/\s/g, '')
    .toLowerCase();
}

function dongBaseName(name: string) {
  return normalizeDongName(name).replace(/(\d+)동$/u, '').replace(/동$/u, '');
}

function getHangjeongDongName(admNm: string) {
  const parts = admNm.trim().split(/\s+/);
  return parts[parts.length - 1] ?? admNm;
}

function ringToPath(ring: number[][]): MapCoord[] {
  const pathCoords = ring.map(([lng, lat]) => ({ lat, lng }));

  if (pathCoords.length > 1) {
    const first = pathCoords[0];
    const last = pathCoords[pathCoords.length - 1];
    if (first.lat === last.lat && first.lng === last.lng) {
      pathCoords.pop();
    }
  }

  return pathCoords;
}

function geometryToPaths(
  geometry: GeoJsonPolygon | GeoJsonMultiPolygon,
  center?: MapCoord,
): MapCoord[][] {
  const rings: MapCoord[][] =
    geometry.type === 'Polygon'
      ? [ringToPath(geometry.coordinates[0])]
      : geometry.coordinates.map((polygon) => ringToPath(polygon[0]));

  if (!center || rings.length === 1) {
    return [rings.sort((a, b) => b.length - a.length)[0]];
  }

  const containing = rings.filter((ring) => pointInRing(center, ring));
  if (containing.length > 0) {
    return [containing.sort((a, b) => b.length - a.length)[0]];
  }

  const nearest = rings
    .map((ring) => ({
      ring,
      distance: distanceToRing(center, ring),
    }))
    .sort((a, b) => a.distance - b.distance)[0];

  return nearest ? [nearest.ring] : [rings[0]];
}

function pointInRing(point: MapCoord, ring: MapCoord[]) {
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i].lng;
    const yi = ring[i].lat;
    const xj = ring[j].lng;
    const yj = ring[j].lat;
    const intersects =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;

    if (intersects) inside = !inside;
  }

  return inside;
}

function distanceToRing(point: MapCoord, ring: MapCoord[]) {
  if (pointInRing(point, ring)) return 0;

  return ring.reduce((min, coord) => {
    const dLat = coord.lat - point.lat;
    const dLng = coord.lng - point.lng;
    const distance = dLat * dLat + dLng * dLng;
    return Math.min(min, distance);
  }, Number.POSITIVE_INFINITY);
}

function loadHangjeongData() {
  if (hangjeongFeatures) return;

  const filePath = path.join(DATA_DIR, 'seoul_hangjeongdong.geojson');
  const raw = fs.readFileSync(filePath, 'utf8');
  const collection = JSON.parse(raw) as GeoJsonCollection<HangjeongFeature>;
  hangjeongFeatures = collection.features;

  guCodeByName = new Map();
  for (const feature of hangjeongFeatures) {
    const guName = normalizeGu(feature.properties.sggnm);
    if (!guCodeByName.has(guName)) {
      guCodeByName.set(guName, feature.properties.sgg.slice(0, 5));
    }
  }
}

function loadLegalData() {
  if (legalFeatures) return;

  const filePath = path.join(DATA_DIR, 'seoul_neighborhoods_geo_simple.json');
  const raw = fs.readFileSync(filePath, 'utf8');
  const collection = JSON.parse(raw) as GeoJsonCollection<LegalFeature>;
  legalFeatures = collection.features;
}

function geometryContainsPoint(
  geometry: GeoJsonPolygon | GeoJsonMultiPolygon,
  point: MapCoord,
) {
  const rings =
    geometry.type === 'Polygon'
      ? [geometry.coordinates[0]]
      : geometry.coordinates.map((polygon) => polygon[0]);

  return rings.some((ring) => pointInRing(point, ringToPath(ring)));
}

function pickBestFeature<T extends { geometry: GeoJsonPolygon | GeoJsonMultiPolygon }>(
  features: T[],
  center?: MapCoord,
) {
  if (features.length === 0) return null;
  if (features.length === 1 || !center) return features[0];

  return features
    .map((feature) => {
      const paths = geometryToPaths(feature.geometry, center);
      const ring = paths[0] ?? [];
      return {
        feature,
        distance: distanceToRing(center, ring),
        contains: pointInRing(center, ring),
      };
    })
    .sort((a, b) => {
      if (a.contains !== b.contains) return a.contains ? -1 : 1;
      return a.distance - b.distance;
    })[0]?.feature;
}

function refineByGu<T extends { properties: { sggnm?: string; EMD_CD?: string } }>(
  features: T[],
  guName?: string,
) {
  if (!guName || features.length <= 1) return features;

  loadHangjeongData();
  const targetGu = normalizeGu(guName);
  const guCode = guCodeByName.get(targetGu);

  const filtered = features.filter((feature) => {
    if ('sggnm' in feature.properties && feature.properties.sggnm) {
      return normalizeGu(feature.properties.sggnm) === targetGu;
    }
    if (guCode && feature.properties.EMD_CD) {
      return feature.properties.EMD_CD.startsWith(guCode);
    }
    return false;
  });

  return filtered.length > 0 ? filtered : features;
}

function lookupHangjeongByCoordinate(center: MapCoord, guName?: string) {
  loadHangjeongData();

  const matches = refineByGu(
    hangjeongFeatures!.filter((feature) => geometryContainsPoint(feature.geometry, center)),
    guName,
  );

  if (matches.length === 0) return null;

  const feature = pickBestFeature(matches, center) ?? matches[0];
  return {
    regionName: getHangjeongDongName(feature.properties.adm_nm),
    guName: feature.properties.sggnm,
    cityName: feature.properties.sidonm,
    paths: geometryToPaths(feature.geometry, center),
    source: 'hangjeong' as const,
  };
}

function lookupLegalByCoordinate(center: MapCoord, guName?: string) {
  loadHangjeongData();
  loadLegalData();

  const matches = refineByGu(
    legalFeatures!.filter((feature) => geometryContainsPoint(feature.geometry, center)),
    guName,
  );

  if (matches.length === 0) return null;

  const feature = pickBestFeature(matches, center) ?? matches[0];
  const guCode = feature.properties.EMD_CD.slice(0, 5);
  const guEntry = [...guCodeByName.entries()].find(([, code]) => code === guCode);

  return {
    regionName: feature.properties.EMD_KOR_NM,
    guName: guName ?? (guEntry ? `${guEntry[0]}구` : ''),
    cityName: '서울특별시',
    paths: geometryToPaths(feature.geometry, center),
    source: 'legal' as const,
  };
}

function findHangjeongCandidates(guName?: string, regionName?: string) {
  loadHangjeongData();
  if (!hangjeongFeatures || !regionName) return [];

  const targetGu = normalizeGu(guName);
  const targetDong = normalizeDongName(regionName);
  const targetBase = dongBaseName(regionName);

  const exact = hangjeongFeatures.filter((feature) => {
    if (targetGu && normalizeGu(feature.properties.sggnm) !== targetGu) return false;
    const featureDong = normalizeDongName(getHangjeongDongName(feature.properties.adm_nm));
    return featureDong === targetDong;
  });

  if (exact.length > 0) return exact;

  return hangjeongFeatures.filter((feature) => {
    if (targetGu && normalizeGu(feature.properties.sggnm) !== targetGu) return false;
    const featureDong = normalizeDongName(getHangjeongDongName(feature.properties.adm_nm));
    const featureBase = dongBaseName(featureDong);
    return featureBase === targetBase && featureDong.startsWith(targetBase);
  });
}

function findLegalCandidates(guName?: string, regionName?: string) {
  loadHangjeongData();
  loadLegalData();
  if (!legalFeatures || !regionName) return [];

  const targetGu = normalizeGu(guName);
  const guCode = guCodeByName.get(targetGu);
  const targetDong = normalizeDongName(regionName);

  return legalFeatures.filter((feature) => {
    if (guCode && !feature.properties.EMD_CD.startsWith(guCode)) return false;
    const featureDong = normalizeDongName(feature.properties.EMD_KOR_NM);
    return (
      featureDong === targetDong ||
      featureDong === `${targetDong}동` ||
      `${featureDong}동` === targetDong
    );
  });
}

function lookupByName(
  regionName: string,
  guName?: string,
  cityName?: string,
  center?: MapCoord,
): AdminRegionLookup | null {
  const hangjeongMatches = findHangjeongCandidates(guName, regionName);
  const hangjeongFeature = pickBestFeature(hangjeongMatches, center);
  if (hangjeongFeature) {
    return {
      regionName: getHangjeongDongName(hangjeongFeature.properties.adm_nm),
      guName: hangjeongFeature.properties.sggnm,
      cityName: hangjeongFeature.properties.sidonm,
      paths: geometryToPaths(hangjeongFeature.geometry, center),
      source: 'hangjeong',
    };
  }

  const legalMatches = findLegalCandidates(guName, regionName);
  const legalFeature = pickBestFeature(legalMatches, center);
  if (legalFeature) {
    return {
      regionName: legalFeature.properties.EMD_KOR_NM,
      guName: guName ?? '',
      cityName: cityName ?? '서울특별시',
      paths: geometryToPaths(legalFeature.geometry, center),
      source: 'legal',
    };
  }

  return null;
}

export function lookupAdminRegion(options: {
  center?: MapCoord;
  regionName?: string;
  guName?: string;
  cityName?: string;
}): AdminRegionLookup | null {
  if (options.cityName && !options.cityName.includes('서울')) {
    return null;
  }

  if (options.center) {
    const byCoordinate =
      lookupHangjeongByCoordinate(options.center, options.guName) ??
      lookupLegalByCoordinate(options.center, options.guName);
    if (byCoordinate) {
      return byCoordinate;
    }
  }

  if (options.regionName) {
    return lookupByName(options.regionName, options.guName, options.cityName, options.center);
  }

  return null;
}

export function lookupAdminBoundary(options: {
  regionName: string;
  guName?: string;
  cityName?: string;
  center?: MapCoord;
}): MapCoord[][] | null {
  return lookupAdminRegion(options)?.paths ?? null;
}
