import { useEffect, useLayoutEffect, useState } from 'react';
import { fetchRegionBoundary, type DaangnRegion } from '../api/daangnClient';
import type { RegionBoundary } from '../types/map';

type SearchBoundaryInput = {
  region: DaangnRegion | null;
  searchCenter: { lat: number; lng: number } | null;
  enabled: boolean;
};

export function useSearchBoundary({ region, searchCenter, enabled }: SearchBoundaryInput) {
  const [searchBoundary, setSearchBoundary] = useState<RegionBoundary | null>(null);
  const [boundaryLoading, setBoundaryLoading] = useState(false);

  const boundaryKey = [
    region?.id ?? '',
    searchCenter?.lat ?? '',
    searchCenter?.lng ?? '',
  ].join('|');

  useLayoutEffect(() => {
    setSearchBoundary(null);
    if (enabled && region && searchCenter) {
      setBoundaryLoading(true);
    } else {
      setBoundaryLoading(false);
    }
  }, [boundaryKey, enabled, region, searchCenter]);

  useEffect(() => {
    if (!region || !searchCenter || !enabled) {
      return;
    }

    const activeRegion = region;
    const activeCenter = searchCenter;
    let cancelled = false;

    async function load() {
      try {
        const result = await fetchRegionBoundary({
          regionId: activeRegion.id,
          regionName: activeRegion.name,
          guName: activeRegion.depth2RegionName,
          cityName: activeRegion.depth1RegionName,
          lat: activeCenter.lat,
          lng: activeCenter.lng,
        });

        if (!cancelled) {
          setSearchBoundary(result.boundary);
        }
      } catch {
        if (!cancelled) {
          setSearchBoundary(null);
        }
      } finally {
        if (!cancelled) {
          setBoundaryLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    region,
    searchCenter,
    boundaryKey,
  ]);

  return { searchBoundary, boundaryLoading };
}
