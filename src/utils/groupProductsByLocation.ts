import type { Product } from '../types/product';
import { filterProductsBySaleStatus, type SaleStatusTab } from './productSaleStatus';

export type RegionGroup = {
  location: string;
  lat: number;
  lng: number;
  count: number;
  availableCount: number;
  products: Product[];
};

function buildLocationGroups(products: Product[]) {
  const map = new Map<string, RegionGroup>();

  for (const product of products) {
    const key = product.location || '기타';
    const existing = map.get(key);

    if (existing) {
      existing.products.push(product);
      if (!product.status) {
        existing.availableCount += 1;
      }
      continue;
    }

    map.set(key, {
      location: key,
      lat: product.lat,
      lng: product.lng,
      count: 0,
      availableCount: product.status ? 0 : 1,
      products: [product],
    });
  }

  return map;
}

export function groupProductsByLocation(
  products: Product[],
  tab: SaleStatusTab = 'available',
): RegionGroup[] {
  return [...buildLocationGroups(products).values()]
    .map((group) => {
      const tabProducts = filterProductsBySaleStatus(group.products, tab);
      return {
        ...group,
        count: tabProducts.length,
        products: tabProducts,
      };
    })
    .filter((group) => group.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function groupProductsForMapMarkers(products: Product[]): RegionGroup[] {
  return [...buildLocationGroups(products).values()]
    .filter((group) => group.products.length > 0)
    .map((group) => ({
      ...group,
      count: group.availableCount,
    }))
    .sort(
      (a, b) =>
        b.availableCount - a.availableCount ||
        b.products.length - a.products.length,
    );
}

export function buildEmptySearchRegionMarker(
  location: string,
  center: { lat: number; lng: number },
): RegionGroup {
  return {
    location,
    lat: center.lat,
    lng: center.lng,
    count: 0,
    availableCount: 0,
    products: [],
  };
}

export function resolveMapMarkers(
  products: Product[],
  emptySearchRegion?: { name: string; lat: number; lng: number } | null,
): RegionGroup[] {
  const markers = groupProductsForMapMarkers(products);
  if (markers.length > 0) return markers;
  if (!emptySearchRegion) return [];
  return [buildEmptySearchRegionMarker(emptySearchRegion.name, emptySearchRegion)];
}

export function getLocationGroupForTab(
  products: Product[],
  location: string,
  tab: SaleStatusTab,
): RegionGroup | null {
  const group = buildLocationGroups(products).get(location);
  if (!group) return null;

  const tabProducts = filterProductsBySaleStatus(group.products, tab);
  if (tabProducts.length === 0) return null;

  return {
    ...group,
    count: tabProducts.length,
    products: tabProducts,
  };
}
