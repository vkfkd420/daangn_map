import { categories } from '../../data/mockCategories';
import './CategoryList.css';

export default function CategoryList() {
  return (
    <section className="category-list" aria-label="카테고리">
      <ul className="category-list__grid">
        {categories.map((category) => (
          <li key={category.id}>
            <button type="button" className="category-list__item">
              <span
                className="category-list__icon"
                style={{ backgroundColor: `${category.color}15` }}
              >
                {category.icon}
              </span>
              <span className="category-list__label">{category.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
