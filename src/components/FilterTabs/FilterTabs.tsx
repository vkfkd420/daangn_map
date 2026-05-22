import { useState } from 'react';
import { filterTabs, type FilterTab } from '../../data/mockCategories';
import './FilterTabs.css';

export default function FilterTabs() {
  const [activeTab, setActiveTab] = useState<FilterTab>('전체');

  return (
    <div className="filter-tabs" role="tablist" aria-label="게시글 필터">
      {filterTabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={activeTab === tab}
          className={`filter-tabs__tab${activeTab === tab ? ' filter-tabs__tab--active' : ''}`}
          onClick={() => setActiveTab(tab)}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
