import './Header.css';

export default function Header() {
  return (
    <div className="header">
      <div className="header__inner">
        <button type="button" className="header__location" aria-label="동네 선택">
          <span className="header__location-text">역삼동</span>
          <ChevronDownIcon />
        </button>
      </div>
    </div>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4 6L8 10L12 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
