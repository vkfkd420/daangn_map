import { type FormEvent, useEffect, useState } from 'react';
import './SearchBar.css';

type SearchBarProps = {
  defaultValue?: string;
  placeholder?: string;
  onSearch: (query: string) => void;
  autoFocus?: boolean;
  variant?: 'default' | 'compact';
};

export default function SearchBar({
  defaultValue = '',
  placeholder = '검색어를 입력해주세요',
  onSearch,
  autoFocus = false,
  variant = 'default',
}: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue);

  useEffect(() => {
    setQuery(defaultValue);
  }, [defaultValue]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query.trim());
  };

  return (
    <form
      className={`search-bar search-bar--${variant}`}
      onSubmit={handleSubmit}
      role="search"
    >
      <div className="search-bar__wrapper">
        <SearchIcon />
        <input
          type="search"
          className="search-bar__input"
          placeholder={placeholder}
          aria-label="검색"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoFocus={autoFocus}
        />
      </div>
    </form>
  );
}

function SearchIcon() {
  return (
    <svg
      className="search-bar__icon"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 17A8 8 0 1 0 9 1a8 8 0 0 0 0 16zM18 18l-4-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
