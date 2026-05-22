import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../../components/SearchBar/SearchBar';
import MapView from '../../components/MapView/MapView';
import MapProductSheet from '../../components/MapProductSheet/MapProductSheet';
import { useProducts } from '../../hooks/useProducts';
import { useSearchBoundary } from '../../hooks/useSearchBoundary';
import { useRegionBoundaryPreview } from '../../hooks/useRegionBoundaryPreview';
import { hasMovedMap, type MapCoord } from '../../utils/mapDistance';
import {
  filterProductsBySaleStatus,
  type SaleStatusTab,
} from '../../utils/productSaleStatus';
import { readSavedMapSearch, writeSavedMapSearch } from '../../utils/mapSearchSession';
import { MAP_CENTER } from '../../types/product';
import './MapPage.css';

function parseCoord(value: string | null) {
  if (!value) return undefined;
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function formatAreaLabel(
  regionName?: string | null,
  guName?: string | null,
  cityName?: string | null,
) {
  if (!regionName) return null;

  const parts = [cityName, guName, regionName]
    .filter(Boolean)
    .map((part) => part!.replace(/^서울특별시$/, '서울시'));

  if (parts.length >= 2) {
    return parts.slice(-2).join(' · ');
  }

  return regionName;
}

export default function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const lat = parseCoord(searchParams.get('lat'));
  const lng = parseCoord(searchParams.get('lng'));

  const savedSearch = useMemo(() => readSavedMapSearch(), []);
  const effectiveLat =
    lat ?? (savedSearch?.query === query ? savedSearch.lat : undefined);
  const effectiveLng =
    lng ?? (savedSearch?.query === query ? savedSearch.lng : undefined);

  const searchInput = useMemo(
    () => ({ query, lat: effectiveLat, lng: effectiveLng }),
    [query, effectiveLat, effectiveLng],
  );

  const urlCenter = useMemo(
    () =>
      lat != null && lng != null ? { lat, lng } : null,
    [lat, lng],
  );

  const { products, region, searchCenter, loading, error } = useProducts(searchInput);

  const [saleStatusTab, setSaleStatusTab] = useState<SaleStatusTab>('available');
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<MapCoord | null>(null);
  const [autoFitBounds, setAutoFitBounds] = useState(true);
  const [hasUserMovedMap, setHasUserMovedMap] = useState(false);

  const showResearchButton = useMemo(() => {
    if (!hasUserMovedMap || !searchCenter || !mapCenter || loading) return false;
    return hasMovedMap(mapCenter, searchCenter);
  }, [hasUserMovedMap, loading, mapCenter, searchCenter]);

  const { searchBoundary, boundaryLoading } = useSearchBoundary({
    region,
    searchCenter,
    enabled: !loading,
  });

  const shouldAutoFit = autoFitBounds && !loading && !boundaryLoading;

  const { previewBoundary, previewRegionName } = useRegionBoundaryPreview(
    mapCenter,
    showResearchButton,
  );

  const handleSearch = (nextQuery: string) => {
    setAutoFitBounds(true);

    const params: Record<string, string> = {};
    if (nextQuery.trim()) {
      params.q = nextQuery.trim();
    }
    const center = mapCenter ?? searchCenter ?? urlCenter;
    if (center) {
      params.lat = String(center.lat);
      params.lng = String(center.lng);
    }
    setSearchParams(params);
  };

  const handleResearch = () => {
    const center = mapCenter ?? searchCenter ?? urlCenter;
    if (!center) return;

    setAutoFitBounds(true);

    const params: Record<string, string> = {
      lat: String(center.lat),
      lng: String(center.lng),
    };
    if (query.trim()) {
      params.q = query.trim();
    }
    setSearchParams(params);
  };

  const handleMapCenterChange = useCallback((center: MapCoord) => {
    setMapCenter(center);
  }, []);

  const handleUserInteraction = useCallback(() => {
    setAutoFitBounds(false);
  }, []);

  const handleUserDragStart = useCallback(() => {
    setHasUserMovedMap(true);
  }, []);

  const handleBoundsFitted = useCallback(() => {
    setAutoFitBounds(false);
  }, []);

  const handleMarkerSelect = useCallback((location: string) => {
    setSelectedLocation((current) => (current === location ? null : location));
    setSaleStatusTab('available');
  }, []);

  const handleCloseSheet = useCallback(() => {
    setSelectedLocation(null);
  }, []);

  useLayoutEffect(() => {
    setAutoFitBounds(true);
    setHasUserMovedMap(false);
    setSaleStatusTab('available');
    setSelectedLocation(null);
  }, [query, lat, lng]);

  useEffect(() => {
    setSelectedLocation(null);
  }, [products]);

  const filteredProducts = useMemo(
    () => filterProductsBySaleStatus(products, saleStatusTab),
    [products, saleStatusTab],
  );

  useEffect(() => {
    if (loading) {
      if (urlCenter) {
        setMapCenter(urlCenter);
      }
      return;
    }

    if (searchCenter) {
      setMapCenter(searchCenter);
    } else if (urlCenter) {
      setMapCenter(urlCenter);
    }
  }, [loading, searchCenter, urlCenter]);

  useEffect(() => {
    if (!searchCenter || loading) return;

    writeSavedMapSearch({
      query,
      lat: searchCenter.lat,
      lng: searchCenter.lng,
    });
  }, [searchCenter, loading, query]);

  const displayCenter = loading
    ? (urlCenter ?? mapCenter ?? MAP_CENTER)
    : (searchCenter ?? urlCenter ?? MAP_CENTER);

  const mapProducts = loading ? [] : products;
  const mapBoundary = loading ? null : searchBoundary;

  const searchAreaLabel = formatAreaLabel(
    searchBoundary?.regionName ?? region?.name,
    searchBoundary?.guName ?? region?.depth2RegionName,
    searchBoundary?.cityName ?? region?.depth1RegionName,
  );

  const emptySearchRegion = useMemo(() => {
    if (loading || products.length > 0 || !searchCenter) return null;

    const name = searchBoundary?.regionName || region?.name || '검색 지역';

    return { name, lat: searchCenter.lat, lng: searchCenter.lng };
  }, [loading, products.length, region?.name, searchBoundary?.regionName, searchCenter]);

  const previewAreaLabel = formatAreaLabel(
    previewBoundary?.regionName ?? previewRegionName,
    previewBoundary?.guName,
    previewBoundary?.cityName,
  );

  const resultAreaLabel = showResearchButton ? previewAreaLabel : searchAreaLabel;

  return (
    <div className="map-page">
      <div className="map-page__map">
        <MapView
          products={mapProducts}
          emptySearchRegion={emptySearchRegion}
          selectedLocation={selectedLocation}
          onMarkerSelect={handleMarkerSelect}
          searchCenter={displayCenter}
          searchBoundary={mapBoundary}
          previewBoundary={previewBoundary}
          showPreview={showResearchButton}
          autoFitBounds={shouldAutoFit}
          ignoreMapInteraction={shouldAutoFit}
          onMapCenterChange={handleMapCenterChange}
          onUserInteraction={handleUserInteraction}
          onUserDragStart={handleUserDragStart}
          onBoundsFitted={handleBoundsFitted}
        />

        <div className="map-page__search">
          <SearchBar
            defaultValue={query}
            onSearch={handleSearch}
            variant="compact"
            placeholder="지도에서 검색"
          />
          {!loading && !error && (
            <p className="map-page__result-count">
              {resultAreaLabel && <span>{resultAreaLabel} · </span>}
              {showResearchButton && (
                <span className="map-page__preview-label">검색 예정 · </span>
              )}
              {query ? `'${query}' ${filteredProducts.length}건` : `전체 ${filteredProducts.length}건`}
            </p>
          )}
        </div>

        {showResearchButton && (
          <button
            type="button"
            className="map-page__research-btn"
            onClick={handleResearch}
          >
            이 위치에서 재검색
          </button>
        )}

        {loading && (
          <div className="map-page__status map-page__status--loading">
            <span className="map-page__spinner" aria-hidden="true" />
            당근마켓 매물을 불러오는 중...
          </div>
        )}

        {error && (
          <div className="map-page__status map-page__status--error">
            <p>{error}</p>
            <p className="map-page__status-hint">
              매물 API 오류입니다. 지도는 표시되지만 마커가 없을 수 있어요.
            </p>
          </div>
        )}

        {selectedLocation && !loading && !error && (
          <MapProductSheet
            products={products}
            filteredProducts={filteredProducts}
            activeTab={saleStatusTab}
            onTabChange={setSaleStatusTab}
            selectedLocation={selectedLocation}
            onClose={handleCloseSheet}
            query={query}
          />
        )}
      </div>
    </div>
  );
}
