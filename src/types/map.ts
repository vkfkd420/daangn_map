export type MapCoord = {
  lat: number;
  lng: number;
};

export type RegionBoundary = {
  regionId: string;
  regionName: string;
  guName?: string;
  cityName?: string;
  paths: MapCoord[][];
};
