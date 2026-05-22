import { useEffect, useRef, useState } from 'react';
import { fetchRegionBoundaryPreview } from '../api/daangnClient';
import type { RegionBoundary } from '../types/map';
import type { MapCoord } from '../utils/mapDistance';

const PREVIEW_DEBOUNCE_MS = 200;

export function useRegionBoundaryPreview(center: MapCoord | null, enabled: boolean) {
  const [previewBoundary, setPreviewBoundary] = useState<RegionBoundary | null>(null);
  const [previewRegionName, setPreviewRegionName] = useState<string | null>(null);
  const cacheRef = useRef(new Map<string, { boundary: RegionBoundary | null; name: string }>());

  useEffect(() => {
    if (!enabled || !center) {
      setPreviewBoundary(null);
      setPreviewRegionName(null);
      return;
    }

    const cacheKey = `${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setPreviewBoundary(cached.boundary);
      setPreviewRegionName(cached.name);
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      try {
        const result = await fetchRegionBoundaryPreview(center.lat, center.lng);
        if (cancelled) return;

        cacheRef.current.set(cacheKey, {
          boundary: result.boundary,
          name: result.region.name,
        });

        setPreviewBoundary(result.boundary);
        setPreviewRegionName(result.region.name);
      } catch {
        if (!cancelled) {
          setPreviewBoundary(null);
          setPreviewRegionName(null);
        }
      }
    }, PREVIEW_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [center?.lat, center?.lng, enabled]);

  return { previewBoundary, previewRegionName };
}
