export type Category = {
  id: string;
  label: string;
  icon: string;
  color: string;
};

export const categories: Category[] = [
  { id: 'trade', label: '중고거래', icon: '🛍️', color: '#FF6F0F' },
  { id: 'job', label: '알바', icon: '💼', color: '#FF9000' },
  { id: 'realty', label: '부동산', icon: '🏠', color: '#DF5839' },
  { id: 'car', label: '중고차', icon: '🚗', color: '#3182F6' },
  { id: 'store', label: '동네업체', icon: '🏪', color: '#FF6F0F' },
  { id: 'community', label: '동네생활', icon: '📢', color: '#00C73C' },
  { id: 'group', label: '모임', icon: '👥', color: '#8B5CF6' },
];

export const filterTabs = ['전체', '중고거래', '동네소식', '동네질문'] as const;

export type FilterTab = (typeof filterTabs)[number];
