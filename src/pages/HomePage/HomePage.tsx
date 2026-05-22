import { useNavigate } from 'react-router-dom';
import SearchBar from '../../components/SearchBar/SearchBar';
import { readSavedMapSearch } from '../../utils/mapSearchSession';
import { popularSearches } from '../../constants/popularSearches';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();

  const goToMap = (query: string) => {
    const params = new URLSearchParams();
    const trimmed = query.trim();

    if (trimmed) {
      params.set('q', trimmed);
    }

    const savedSearch = readSavedMapSearch();
    if (savedSearch?.query === trimmed) {
      params.set('lat', String(savedSearch.lat));
      params.set('lng', String(savedSearch.lng));
    }

    const search = params.toString();
    navigate(search ? `/map?${search}` : '/map');
  };

  return (
    <div className="home-page">
      <div className="home-page__hero">
        <span className="home-page__logo" aria-hidden="true">
          🥕
        </span>
        <h1 className="home-page__title">동네 중고거래 지도</h1>
        <p className="home-page__desc">
          검색하면 근처 매물을 지도에서 바로 확인할 수 있어요
        </p>
      </div>

      <SearchBar onSearch={goToMap} autoFocus />

      <div className="home-page__suggestions">
        <p className="home-page__suggestions-label">인기 검색어</p>
        <ul className="home-page__chips">
          {popularSearches.map((keyword) => (
            <li key={keyword}>
              <button
                type="button"
                className="home-page__chip"
                onClick={() => goToMap(keyword)}
              >
                {keyword}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
