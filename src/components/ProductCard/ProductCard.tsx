import { formatPrice, type Product } from '../../data/mockProducts';
import './ProductCard.css';

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const isFree = product.price === null;

  return (
    <article className="product-card">
      <div
        className="product-card__image"
        style={{
          background: `linear-gradient(135deg, hsl(${product.imageHue}, 45%, 75%), hsl(${product.imageHue}, 35%, 60%))`,
        }}
        aria-hidden="true"
      >
        {product.status && (
          <span className={`product-card__badge product-card__badge--${product.status}`}>
            {product.status === 'reserved' ? '예약중' : '거래완료'}
          </span>
        )}
      </div>

      <div className="product-card__body">
        <h3 className="product-card__title">{product.title}</h3>
        <p className="product-card__meta">
          {product.location} · {product.timeAgo}
        </p>
        <p className={`product-card__price${isFree ? ' product-card__price--free' : ''}`}>
          {formatPrice(product.price)}
        </p>

        <div className="product-card__stats">
          {product.comments > 0 && (
            <span className="product-card__stat">
              <ChatIcon />
              {product.comments}
            </span>
          )}
          {product.likes > 0 && (
            <span className="product-card__stat">
              <HeartIcon />
              {product.likes}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function ChatIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M7 12.5C10.5 12.5 13 10.2 13 7.25C13 4.3 10.5 2 7 2C3.5 2 1 4.3 1 7.25C1 8.4 1.4 9.45 2.05 10.3L1 13L3.85 12.05C4.75 12.55 5.85 12.85 7 12.85"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M7 12.5L6.15 11.72C3.05 8.86 1 6.94 1 4.62C1 2.78 2.4 1.38 4.24 1.38C5.32 1.38 6.36 1.92 7 2.74C7.64 1.92 8.68 1.38 9.76 1.38C11.6 1.38 13 2.78 13 4.62C13 6.94 10.95 8.86 7.85 11.72L7 12.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
