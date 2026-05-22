import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { Container, Marker, NaverMap, Polygon, useMap, useNavermaps } from 'react-naver-maps';
import { MAP_CENTER } from '../../types/product';
import type { RegionBoundary } from '../../types/map';
import { resolveMapMarkers, type RegionGroup } from '../../utils/groupProductsByLocation';
import type { Product } from '../../types/product';
import type { MapCoord } from '../../utils/mapDistance';
import './MapView.css';

type MapViewProps = {
  products: Product[];
  emptySearchRegion?: { name: string; lat: number; lng: number } | null;
  selectedLocation: string | null;
  onMarkerSelect: (location: string) => void;
  searchCenter: MapCoord | null;
  searchBoundary: RegionBoundary | null;
  previewBoundary: RegionBoundary | null;
  showPreview: boolean;
  autoFitBounds: boolean;
  ignoreMapInteraction: boolean;
  onMapCenterChange: (center: MapCoord) => void;
  onUserInteraction: () => void;
  onUserDragStart: () => void;
  onBoundsFitted: () => void;
};

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  error: Error | null;
};

class MapErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="map-view map-view__error">
          <p>네이버 지도를 불러오지 못했습니다.</p>
          <p className="map-view__error-hint">
            NCP 콘솔에서 Dynamic Map 활성화와 Web URL(`http://localhost:5173`) 등록을 확인해 주세요.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

function MapInteractionHandler({
  onMapCenterChange,
  onUserInteraction,
  onUserDragStart,
  ignoreInteraction,
}: {
  onMapCenterChange: (center: MapCoord) => void;
  onUserInteraction: () => void;
  onUserDragStart: () => void;
  ignoreInteraction: boolean;
}) {
  const map = useMap();
  const navermaps = useNavermaps();

  useEffect(() => {
    const dragStartListener = navermaps.Event.addListener(map, 'dragstart', () => {
      if (ignoreInteraction) return;
      onUserDragStart();
      onUserInteraction();
    });
    const zoomListener = navermaps.Event.addListener(map, 'zoom_changed', () => {
      if (ignoreInteraction) return;
      onUserInteraction();
    });
    const idleListener = navermaps.Event.addListener(map, 'idle', () => {
      const center = map.getCenter();
      onMapCenterChange({ lat: center.y, lng: center.x });
    });

    const center = map.getCenter();
    onMapCenterChange({ lat: center.y, lng: center.x });

    return () => {
      navermaps.Event.removeListener(dragStartListener);
      navermaps.Event.removeListener(zoomListener);
      navermaps.Event.removeListener(idleListener);
    };
  }, [ignoreInteraction, map, navermaps, onMapCenterChange, onUserDragStart, onUserInteraction]);

  return null;
}

function FitBounds({
  regionGroups,
  searchCenter,
  boundary,
  autoFitBounds,
  onBoundsFitted,
}: {
  regionGroups: RegionGroup[];
  searchCenter: MapCoord | null;
  boundary: RegionBoundary | null;
  autoFitBounds: boolean;
  onBoundsFitted: () => void;
}) {
  const map = useMap();
  const navermaps = useNavermaps();

  useEffect(() => {
    if (!autoFitBounds) return;

    const fitPadding = { top: 120, right: 40, bottom: 40, left: 40 };

    if (boundary?.paths[0]?.length) {
      const bounds = boundary.paths[0].reduce((acc, point) => {
        return acc.extend(new navermaps.LatLng(point.lat, point.lng));
      }, new navermaps.LatLngBounds(
        new navermaps.LatLng(boundary.paths[0][0].lat, boundary.paths[0][0].lng),
        new navermaps.LatLng(boundary.paths[0][0].lat, boundary.paths[0][0].lng),
      ));

      map.fitBounds(bounds, fitPadding);
      onBoundsFitted();
      return;
    }

    if (regionGroups.length === 0) {
      const center = searchCenter ?? MAP_CENTER;
      map.setCenter(new navermaps.LatLng(center.lat, center.lng));
      map.setZoom(14);
      onBoundsFitted();
      return;
    }

    if (regionGroups.length === 1) {
      map.setCenter(new navermaps.LatLng(regionGroups[0].lat, regionGroups[0].lng));
      map.setZoom(15);
      onBoundsFitted();
      return;
    }

    const bounds = regionGroups.reduce((acc, group) => {
      return acc.extend(new navermaps.LatLng(group.lat, group.lng));
    }, new navermaps.LatLngBounds(
      new navermaps.LatLng(regionGroups[0].lat, regionGroups[0].lng),
      new navermaps.LatLng(regionGroups[0].lat, regionGroups[0].lng),
    ));

    map.fitBounds(bounds, fitPadding);
    onBoundsFitted();
  }, [autoFitBounds, boundary, map, navermaps, onBoundsFitted, regionGroups, searchCenter]);

  return null;
}

function SearchRegionOverlay({
  boundary,
  isPreview,
}: {
  boundary: RegionBoundary;
  isPreview: boolean;
}) {
  const strokeColor = isPreview ? '#ff6f0f' : '#f04533';

  return (
    <>
      {boundary.paths.map((path, index) => (
        <Polygon
          key={`${boundary.regionId}-${index}`}
          paths={[path]}
          strokeColor={strokeColor}
          strokeOpacity={isPreview ? 0.85 : 1}
          strokeWeight={isPreview ? 2 : 2}
          strokeStyle={isPreview ? 'dash' : 'solid'}
          fillColor={strokeColor}
          fillOpacity={isPreview ? 0.1 : 0.12}
          clickable={false}
          zIndex={50}
        />
      ))}
    </>
  );
}

function RegionMarker({
  group,
  isSelected,
  onSelect,
}: {
  group: RegionGroup;
  isSelected: boolean;
  onSelect: (group: RegionGroup) => void;
}) {
  const navermaps = useNavermaps();

  const icon = useMemo(
    () =>
      ({
        content: `
        <span class="map-marker__region${isSelected ? ' map-marker__region--selected' : ''}${group.count === 0 ? ' map-marker__region--no-available' : ''}">
          <span class="map-marker__region-name">${group.location}</span>
          <span class="map-marker__region-count">${group.count}</span>
        </span>
      `,
        anchor: new navermaps.Point(0, 0),
      }) as naver.maps.HtmlIcon,
    [group.count, group.location, isSelected, navermaps.Point],
  );

  return (
    <Marker
      position={{ lat: group.lat, lng: group.lng }}
      icon={icon}
      onClick={() => onSelect(group)}
      zIndex={isSelected ? 200 : 100}
    />
  );
}

function MapContent({
  products,
  emptySearchRegion,
  selectedLocation,
  onMarkerSelect,
  searchCenter,
  searchBoundary,
  previewBoundary,
  showPreview,
  autoFitBounds,
  ignoreMapInteraction,
  onMapCenterChange,
  onUserInteraction,
  onUserDragStart,
  onBoundsFitted,
}: MapViewProps) {
  const markerGroups = useMemo(
    () => resolveMapMarkers(products, emptySearchRegion),
    [emptySearchRegion, products],
  );

  return (
    <Container className="map-view__container" style={{ width: '100%', height: '100%' }}>
      <NaverMap
        defaultCenter={searchCenter ?? MAP_CENTER}
        defaultZoom={14}
        minZoom={10}
        maxZoom={18}
      >
        <MapInteractionHandler
          onMapCenterChange={onMapCenterChange}
          onUserInteraction={onUserInteraction}
          onUserDragStart={onUserDragStart}
          ignoreInteraction={ignoreMapInteraction}
        />
        <FitBounds
          regionGroups={markerGroups}
          searchCenter={searchCenter}
          boundary={searchBoundary}
          autoFitBounds={autoFitBounds}
          onBoundsFitted={onBoundsFitted}
        />
        {searchBoundary && <SearchRegionOverlay boundary={searchBoundary} isPreview={false} />}
        {showPreview && previewBoundary && (
          <SearchRegionOverlay boundary={previewBoundary} isPreview />
        )}
        {markerGroups.map((group) => (
          <RegionMarker
            key={group.location}
            group={group}
            isSelected={selectedLocation === group.location}
            onSelect={(nextGroup) => onMarkerSelect(nextGroup.location)}
          />
        ))}
      </NaverMap>
    </Container>
  );
}

export default function MapView(props: MapViewProps) {
  return (
    <div className="map-view">
      <MapErrorBoundary>
        <Suspense fallback={<div className="map-view__fallback">지도를 불러오는 중...</div>}>
          <MapContent {...props} />
        </Suspense>
      </MapErrorBoundary>
    </div>
  );
}
