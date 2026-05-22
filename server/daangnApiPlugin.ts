import type { Plugin, ViteDevServer } from 'vite';
import { geocodeAddress } from './geocode';
import { fetchRegionBoundary } from './regionBoundary';
import { resolveRegionFromCoords } from './regionLookup';
import { parseDaangnSearchPage, type DaangnRegionMeta } from './parseDaangnHtml';

type Env = Record<string, string>;

type ApiProduct = {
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

function buildRegionAddress(region: DaangnRegionMeta) {
  return [region.depth1RegionName, region.depth2RegionName, region.depth3RegionName]
    .filter(Boolean)
    .join(' ');
}

function formatTimeAgo(isoDate?: string) {
  if (!isoDate) return '';

  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;

  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

function mapStatus(status?: string): ApiProduct['status'] | undefined {
  if (status === 'Reserved') return 'reserved';
  if (status === 'Closed') return 'sold';
  return undefined;
}

function parsePrice(price?: string | null): number | null {
  if (!price) return null;

  const value = Number.parseFloat(price);
  if (Number.isNaN(value) || value <= 0) return null;
  return Math.round(value);
}

async function handleSearch(reqUrl: string, env: Env) {
  const url = new URL(reqUrl, 'http://localhost');
  const query = url.searchParams.get('q')?.trim() ?? '';
  const latParam = url.searchParams.get('lat');
  const lngParam = url.searchParams.get('lng');

  const geocodeClientId = env.NAVER_GEOCODE_CLIENT_ID;
  const geocodeClientSecret = env.NAVER_GEOCODE_CLIENT_SECRET;

  let regionId = url.searchParams.get('regionId') ?? env.DAANGN_REGION_ID ?? '6035';
  let searchCenter = { lat: 37.5012, lng: 127.0368 };
  let hasSearchCoords = false;
  let resolvedRegion: Awaited<ReturnType<typeof resolveRegionFromCoords>> | null = null;

  if (latParam && lngParam) {
    const lat = Number.parseFloat(latParam);
    const lng = Number.parseFloat(lngParam);

    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      resolvedRegion = await resolveRegionFromCoords(lat, lng);
      regionId = resolvedRegion.id;
      searchCenter = { lat, lng };
      hasSearchCoords = true;
    }
  } else {
    const coords = await geocodeAddress('', geocodeClientId, geocodeClientSecret, regionId);
    searchCenter = { lat: coords.lat, lng: coords.lng };
  }

  const daangnUrl = new URL('https://www.daangn.com/kr/buy-sell/');
  daangnUrl.searchParams.set('in', regionId);
  if (query) {
    daangnUrl.searchParams.set('search', query);
  }

  const daangnResponse = await fetch(daangnUrl.toString(), {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'ko-KR,ko;q=0.9',
    },
  });

  if (!daangnResponse.ok) {
    return Response.json(
      { error: `당근마켓 요청 실패 (${daangnResponse.status})` },
      { status: 502 },
    );
  }

  const html = await daangnResponse.text();
  const { region, articles } = parseDaangnSearchPage(html);

  if (resolvedRegion) {
    region.id = resolvedRegion.id;
    region.name = resolvedRegion.name;
    region.depth1RegionName = resolvedRegion.cityName ?? region.depth1RegionName;
    region.depth2RegionName = resolvedRegion.guName ?? region.depth2RegionName;
    region.depth3RegionName = resolvedRegion.name;
  }

  const regionAddress = buildRegionAddress(region) || region.name;
  const mapFallback = hasSearchCoords ? searchCenter : undefined;
  const baseCoords = hasSearchCoords
    ? searchCenter
    : await geocodeAddress(
        regionAddress,
        geocodeClientId,
        geocodeClientSecret,
        region.id,
        mapFallback,
      );

  const regionCoordsCache = new Map<string, { lat: number; lng: number }>();
  regionCoordsCache.set(region.id, baseCoords);

  const products: ApiProduct[] = [];

  for (const article of articles) {
    const articleRegionId = article.region?.dbId ?? region.id;
    let coords = regionCoordsCache.get(articleRegionId);

    if (!coords) {
      if (hasSearchCoords) {
        coords = baseCoords;
      } else {
        const articleRegionName = article.region?.name ?? region.name;
        const articleAddress =
          articleRegionId === region.id
            ? regionAddress
            : `${region.depth1RegionName ?? '서울특별시'} ${region.depth2RegionName ?? ''} ${articleRegionName}`.trim();

        coords = await geocodeAddress(
          articleAddress,
          geocodeClientId,
          geocodeClientSecret,
          articleRegionId,
          mapFallback ?? baseCoords,
        );
      }
      regionCoordsCache.set(articleRegionId, coords);
    }

    products.push({
      id: article.href,
      title: article.title,
      price: parsePrice(article.price),
      location: article.region?.name ?? region.name,
      timeAgo: formatTimeAgo(article.createdAt),
      lat: coords.lat,
      lng: coords.lng,
      thumbnail: article.thumbnail,
      href: article.href,
      status: mapStatus(article.status),
    });
  }

  return Response.json({
    query,
    region,
    searchCenter,
    count: products.length,
    products,
  });
}

async function handleRegionBoundary(reqUrl: string) {
  const url = new URL(reqUrl, 'http://localhost');
  const lat = Number.parseFloat(url.searchParams.get('lat') ?? '');
  const lng = Number.parseFloat(url.searchParams.get('lng') ?? '');
  const regionIdParam = url.searchParams.get('regionId');
  const regionNameParam = url.searchParams.get('regionName');
  const guNameParam = url.searchParams.get('guName');
  const cityNameParam = url.searchParams.get('cityName');

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return Response.json({ error: 'lat, lng가 필요합니다.' }, { status: 400 });
  }

  const center = { lat, lng };
  let regionId = regionIdParam ?? '';
  let regionName = regionNameParam ?? '';
  let guName = guNameParam ?? undefined;
  let cityName = cityNameParam ?? undefined;

  // 서울 GeoJSON 로컬 조회를 먼저 시도 (OSM/당근 API보다 훨씬 빠름)
  let boundary = await fetchRegionBoundary({
    regionId: regionId || 'preview',
    regionName: regionName || 'preview',
    guName,
    cityName,
    center,
  });

  if (boundary && (!regionId || !regionName)) {
    regionId = boundary.regionId;
    regionName = boundary.regionName;
    guName = guName ?? boundary.guName;
    cityName = cityName ?? boundary.cityName;
  }

  if (!boundary && (!regionId || !regionName)) {
    const resolved = await resolveRegionFromCoords(lat, lng);
    regionId = resolved.id;
    regionName = resolved.name;
    guName = resolved.guName;
    cityName = resolved.cityName;

    boundary = await fetchRegionBoundary({
      regionId,
      regionName,
      guName,
      cityName,
      center,
    });
  }

  return Response.json({
    region: { id: regionId, name: regionName, guName, cityName },
    boundary,
  });
}

function attachDaangnApi(server: ViteDevServer, env: Env) {
  server.middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith('/api/daangn/')) {
      next();
      return;
    }

    try {
      const response = req.url.startsWith('/api/daangn/region-boundary')
        ? await handleRegionBoundary(req.url)
        : req.url.startsWith('/api/daangn/search')
          ? await handleSearch(req.url, env)
          : null;

      if (!response) {
        next();
        return;
      }

      const body = await response.text();
      res.statusCode = response.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(body);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: message }));
    }
  });
}

export function daangnApiPlugin(env: Env): Plugin {
  return {
    name: 'daangn-api',
    configureServer(server) {
      attachDaangnApi(server, env);
    },
  };
}
