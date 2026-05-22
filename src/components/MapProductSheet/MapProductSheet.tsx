import { useMemo } from 'react';
import SaleStatusTabs from '../SaleStatusTabs/SaleStatusTabs';
import { formatPrice, type Product } from '../../types/product';
import type { SaleStatusTab } from '../../utils/productSaleStatus';
import './MapProductSheet.css';

type MapProductSheetProps = {
  products: Product[];
  filteredProducts: Product[];
  activeTab: SaleStatusTab;
  onTabChange: (tab: SaleStatusTab) => void;
  selectedLocation: string;
  onClose: () => void;
  query: string;
};

export default function MapProductSheet({
  products,
  filteredProducts,
  activeTab,
  onTabChange,
  selectedLocation,
  onClose,
  query,
}: MapProductSheetProps) {
  const locationProducts = useMemo(
    () => products.filter((product) => product.location === selectedLocation),
    [products, selectedLocation],
  );

  const listProducts = useMemo(
    () => filteredProducts.filter((product) => product.location === selectedLocation),
    [filteredProducts, selectedLocation],
  );

  return (
    <section className="map-product-sheet" aria-label="매물 목록">
      <div className="map-product-sheet__header">
        <div className="map-product-sheet__title-row">
          <div>
            <p className="map-product-sheet__location">{selectedLocation}</p>
            <p className="map-product-sheet__summary">
              {query ? `'${query}' 검색 결과` : '주변 매물'}
            </p>
          </div>
          <button
            type="button"
            className="map-product-sheet__close"
            onClick={onClose}
            aria-label="목록 닫기"
          >
            ✕
          </button>
        </div>
        <SaleStatusTabs
          products={locationProducts}
          activeTab={activeTab}
          onChange={onTabChange}
          variant="sheet"
        />
      </div>

      <div className="map-product-sheet__list" key={activeTab}>
        {listProducts.length === 0 ? (
          <p className="map-product-sheet__empty">해당 상태의 매물이 없어요</p>
        ) : (
          <ul className="map-product-sheet__list-inner">
            {listProducts.map((product) => (
              <li key={product.id}>
                <a
                  className="map-product-sheet__item"
                  href={product.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {product.thumbnail ? (
                    <img className="map-product-sheet__thumb" src={product.thumbnail} alt="" />
                  ) : (
                    <div className="map-product-sheet__thumb map-product-sheet__thumb--empty" />
                  )}
                  <div className="map-product-sheet__info">
                    <p className="map-product-sheet__item-title">{product.title}</p>
                    <p className="map-product-sheet__meta">
                      {product.location} · {product.timeAgo}
                    </p>
                    <p
                      className={`map-product-sheet__price${product.price === null ? ' map-product-sheet__price--free' : ''}`}
                    >
                      {formatPrice(product.price)}
                      {product.status === 'reserved' && ' · 예약중'}
                      {product.status === 'sold' && ' · 거래완료'}
                    </p>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
