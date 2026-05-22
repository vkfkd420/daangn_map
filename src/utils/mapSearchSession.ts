const STORAGE_KEY = 'daangn_map_search';

type SavedMapSearch = {
  query: string;
  lat: number;
  lng: number;
};

export function readSavedMapSearch(): SavedMapSearch | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as SavedMapSearch;
    if (
      typeof parsed.query !== 'string' ||
      typeof parsed.lat !== 'number' ||
      typeof parsed.lng !== 'number'
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function writeSavedMapSearch(search: SavedMapSearch) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(search));
}
