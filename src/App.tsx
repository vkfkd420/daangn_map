import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { NavermapsProvider } from 'react-naver-maps';
import Layout from './components/Layout/Layout';
import HomePage from './pages/HomePage/HomePage';
import MapPage from './pages/MapPage/MapPage';

const naverMapClientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;

function App() {
  return (
    <NavermapsProvider ncpKeyId={naverMapClientId || 'MISSING_NAVER_KEY'}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="map" element={<MapPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </NavermapsProvider>
  );
}

export default App;
