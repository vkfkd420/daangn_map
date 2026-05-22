export type Product = {
  id: string;
  title: string;
  price: number | null;
  location: string;
  timeAgo: string;
  lat: number;
  lng: number;
  thumbnail?: string;
  href?: string;
  status?: 'reserved' | 'sold';
};

export const MAP_CENTER = { lat: 37.5012, lng: 127.042 } as const;

export function formatPrice(price: number | null): string {
  if (price === null) return '나눔';
  if (price === 0) return '무료';
  return `${price.toLocaleString('ko-KR')}원`;
}
