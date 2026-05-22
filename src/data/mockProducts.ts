export type Product = {
  id: string;
  title: string;
  price: number | null;
  location: string;
  timeAgo: string;
  imageHue: number;
  likes: number;
  comments: number;
  status?: 'reserved' | 'sold';
  category: string;
  lat: number;
  lng: number;
};

export const mockProducts: Product[] = [
  {
    id: '1',
    title: '아이패드 에어 5세대 64GB 스페이스 그레이',
    price: 450000,
    location: '역삼동',
    timeAgo: '3분 전',
    imageHue: 210,
    likes: 12,
    comments: 3,
    category: '중고거래',
    lat: 37.5012,
    lng: 127.0368,
  },
  {
    id: '2',
    title: '이케아 책상 + 의자 세트 (나눔)',
    price: null,
    location: '역삼1동',
    timeAgo: '10분 전',
    imageHue: 35,
    likes: 28,
    comments: 15,
    category: '중고거래',
    lat: 37.4998,
    lng: 127.0342,
  },
  {
    id: '3',
    title: '역삼역 근처 원룸 구합니다 (보증금 500)',
    price: 550000,
    location: '역삼동',
    timeAgo: '23분 전',
    imageHue: 160,
    likes: 5,
    comments: 8,
    category: '동네질문',
    lat: 37.5005,
    lng: 127.0391,
  },
  {
    id: '4',
    title: '맥북 프로 M1 13인치 256GB',
    price: 850000,
    location: '삼성동',
    timeAgo: '1시간 전',
    imageHue: 280,
    likes: 34,
    comments: 7,
    status: 'reserved',
    category: '중고거래',
    lat: 37.5089,
    lng: 127.0632,
  },
  {
    id: '5',
    title: '이번 주말 역삼동 벚꽃 산책 같이 하실 분!',
    price: null,
    location: '역삼동',
    timeAgo: '2시간 전',
    imageHue: 340,
    likes: 42,
    comments: 19,
    category: '동네소식',
    lat: 37.5024,
    lng: 127.0375,
  },
  {
    id: '6',
    title: '닌텐도 스위치 OLED 화이트 풀박스',
    price: 280000,
    location: '대치동',
    timeAgo: '3시간 전',
    imageHue: 0,
    likes: 18,
    comments: 4,
    category: '중고거래',
    lat: 37.4948,
    lng: 127.0618,
  },
  {
    id: '7',
    title: '강남구청 앞 카페 추천해주세요',
    price: null,
    location: '역삼동',
    timeAgo: '4시간 전',
    imageHue: 45,
    likes: 9,
    comments: 22,
    category: '동네질문',
    lat: 37.4976,
    lng: 127.0355,
  },
  {
    id: '8',
    title: '무선 이어폰 에어팟 프로 2세대',
    price: 180000,
    location: '논현동',
    timeAgo: '5시간 전',
    imageHue: 190,
    likes: 21,
    comments: 6,
    category: '중고거래',
    lat: 37.5116,
    lng: 127.0216,
  },
];

export const MAP_CENTER = { lat: 37.5012, lng: 127.042 } as const;

export function formatPrice(price: number | null): string {
  if (price === null) return '나눔';
  if (price === 0) return '무료';
  return `${price.toLocaleString('ko-KR')}원`;
}

export function filterProducts(products: Product[], query: string): Product[] {
  const trimmed = query.trim();
  if (!trimmed) return products;

  const lower = trimmed.toLowerCase();
  return products.filter(
    (product) =>
      product.title.toLowerCase().includes(lower) ||
      product.location.toLowerCase().includes(lower),
  );
}

export const popularSearches = ['아이패드', '맥북', '에어팟', '닌텐도', '나눔'];
