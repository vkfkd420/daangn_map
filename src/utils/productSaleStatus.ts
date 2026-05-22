import type { Product } from '../types/product';

export type SaleStatusTab = 'available' | 'reserved' | 'sold';

export const SALE_STATUS_TABS: { id: SaleStatusTab; label: string }[] = [
  { id: 'available', label: '판매중' },
  { id: 'reserved', label: '거래중' },
  { id: 'sold', label: '거래완료' },
];

export function filterProductsBySaleStatus(
  products: Product[],
  tab: SaleStatusTab,
): Product[] {
  if (tab === 'available') {
    return products.filter((product) => !product.status);
  }
  if (tab === 'reserved') {
    return products.filter((product) => product.status === 'reserved');
  }
  return products.filter((product) => product.status === 'sold');
}

export function countProductsBySaleStatus(products: Product[]) {
  let available = 0;
  let reserved = 0;
  let sold = 0;

  for (const product of products) {
    if (product.status === 'reserved') {
      reserved += 1;
    } else if (product.status === 'sold') {
      sold += 1;
    } else {
      available += 1;
    }
  }

  return { available, reserved, sold, total: products.length };
}

export function getSaleStatusCount(products: Product[], tab: SaleStatusTab) {
  const counts = countProductsBySaleStatus(products);
  if (tab === 'available') return counts.available;
  if (tab === 'reserved') return counts.reserved;
  return counts.sold;
}
