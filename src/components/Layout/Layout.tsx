import { Outlet, useLocation } from 'react-router-dom';
import Header from '../Header/Header';
import BottomNav from '../BottomNav/BottomNav';
import './Layout.css';

export default function Layout() {
  const { pathname } = useLocation();
  const isMapPage = pathname.startsWith('/map');

  return (
    <div className={`layout${isMapPage ? ' layout--map' : ''}`}>
      {!isMapPage && (
        <header className="layout__header">
          <Header />
        </header>
      )}

      <main className="layout__main">
        <div className={`layout__content${isMapPage ? ' layout__content--map' : ''}`}>
          <Outlet />
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
