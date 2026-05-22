export type DaangnRegionMeta = {
  id: string;
  name: string;
  depth1RegionName?: string;
  depth2RegionName?: string;
  depth3RegionName?: string;
};

export type DaangnArticle = {
  href: string;
  title: string;
  price?: string | null;
  thumbnail?: string;
  status?: string;
  createdAt?: string;
  region?: {
    dbId?: string;
    name?: string;
  };
};

type RemixLoaderData = {
  state?: {
    loaderData?: Record<
      string,
      {
        region?: DaangnRegionMeta;
        allPage?: {
          fleamarketArticles?: DaangnArticle[];
        };
      }
    >;
  };
};

export function parseDaangnSearchPage(html: string) {
  const match = html.match(/window\.__remixContext = (\{.*?\});<\/script>/s);
  if (!match) {
    throw new Error('당근마켓 페이지 데이터를 찾을 수 없습니다.');
  }

  const context = JSON.parse(match[1]) as RemixLoaderData;
  const pageData = context.state?.loaderData?.['routes/kr.buy-sell._index'];

  if (!pageData) {
    throw new Error('당근마켓 검색 결과를 불러오지 못했습니다.');
  }

  return {
    region: pageData.region ?? { id: '6035', name: '역삼동' },
    articles: pageData.allPage?.fleamarketArticles ?? [],
  };
}
