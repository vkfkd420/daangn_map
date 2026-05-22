import { useEffect, useLayoutEffect, useState } from 'react';
import { searchDaangnProducts, type DaangnRegion, type SearchParams } from '../api/daangnClient';
import type { Product } from '../types/product';

export function useProducts(search: SearchParams) {
  const [products, setProducts] = useState<Product[]>([]);
  const [region, setRegion] = useState<DaangnRegion | null>(null);
  const [searchCenter, setSearchCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchKey = [
    search.query ?? '',
    search.regionId ?? '',
    search.lat ?? '',
    search.lng ?? '',
  ].join('|');

  useLayoutEffect(() => {
    setLoading(true);
    setError(null);
    setSearchCenter(null);
    setRegion(null);
    setProducts([]);
  }, [searchKey]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await searchDaangnProducts(search);
        if (!cancelled) {
          setProducts(result.products);
          setRegion(result.region);
          setSearchCenter(result.searchCenter);
        }
      } catch (err) {
        if (!cancelled) {
          setProducts([]);
          setRegion(null);
          setSearchCenter(null);
          setError(err instanceof Error ? err.message : '검색에 실패했습니다.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [searchKey]);

  return { products, region, searchCenter, loading, error };
}
