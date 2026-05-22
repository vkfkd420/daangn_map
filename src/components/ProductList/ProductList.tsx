import { mockProducts } from '../../data/mockProducts';
import ProductCard from '../ProductCard/ProductCard';
import './ProductList.css';

export default function ProductList() {
  return (
    <section className="product-list" aria-label="중고거래 게시글">
      <ul className="product-list__items">
        {mockProducts.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
