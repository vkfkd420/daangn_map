import {
  countProductsBySaleStatus,
  SALE_STATUS_TABS,
  type SaleStatusTab,
} from '../../utils/productSaleStatus';
import type { Product } from '../../types/product';
import './SaleStatusTabs.css';

type SaleStatusTabsProps = {
  products: Product[];
  activeTab: SaleStatusTab;
  onChange: (tab: SaleStatusTab) => void;
  variant?: 'overlay' | 'sheet';
};

export default function SaleStatusTabs({
  products,
  activeTab,
  onChange,
  variant = 'overlay',
}: SaleStatusTabsProps) {
  const counts = countProductsBySaleStatus(products);

  const countByTab: Record<SaleStatusTab, number> = {
    available: counts.available,
    reserved: counts.reserved,
    sold: counts.sold,
  };

  return (
    <div
      className={`sale-status-tabs${variant === 'sheet' ? ' sale-status-tabs--sheet' : ''}`}
      role="tablist"
      aria-label="매물 상태"
    >
      {SALE_STATUS_TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          className={`sale-status-tabs__tab${activeTab === tab.id ? ' sale-status-tabs__tab--active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          <span className="sale-status-tabs__count">{countByTab[tab.id]}</span>
        </button>
      ))}
    </div>
  );
}
