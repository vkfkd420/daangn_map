import { NavLink } from 'react-router-dom';
import './BottomNav.css';

const navItems = [
  { id: 'home', label: '홈', to: '/', icon: 'home' as const },
  { id: 'map', label: '동네지도', to: '/map', icon: 'map' as const },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="하단 네비게이션">
      <ul className="bottom-nav__list">
        {navItems.map((item) => (
          <li key={item.id} className="bottom-nav__cell">
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                ['bottom-nav__item', isActive && 'bottom-nav__item--active']
                  .filter(Boolean)
                  .join(' ')
              }
            >
              <span className="bottom-nav__icon-wrap">
                <NavIcon icon={item.icon} />
              </span>
              <span className="bottom-nav__label">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function NavIcon({ icon }: { icon: 'home' | 'map' }) {
  const className = 'bottom-nav__svg';

  if (icon === 'home') {
    return (
      <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4.5 10.2L12 4.5L19.5 10.2V19.5C19.5 19.9142 19.1642 20.25 18.75 20.25H15V14.25H9V20.25H5.25C4.83579 20.25 4.5 19.9142 4.5 19.5V10.2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8.5 18.5L3.5 16V6.5L8.5 9M8.5 18.5L15.5 15.5M8.5 18.5V9M15.5 15.5L20.5 18V8.5L15.5 5.5M15.5 15.5V5.5L8.5 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
