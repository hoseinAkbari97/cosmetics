import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function ShopPage() {
  const { t, categories, products, loading } = useShop();
  const [params] = useSearchParams();
  const qs = params.toString();
  const [activeCat, setActiveCat] = useState(params.get('cat') || 'all');
  const [query, setQuery] = useState(params.get('q') || '');

  useEffect(() => {
    setActiveCat(params.get('cat') || 'all');
    setQuery(params.get('q') || '');
  }, [qs]);

  const lower = query.trim().toLowerCase();
  const visible = products.filter(
    (p) =>
      (activeCat === 'all' || p.category === activeCat) &&
      (!lower ||
        p.name.toLowerCase().includes(lower) ||
        p.desc.toLowerCase().includes(lower) ||
        p.category_name.toLowerCase().includes(lower))
  );

  return (
    <div className="page">
      <div className="section-head">
        <h2>{t.shopTitle}</h2>
        <p>{t.shopSub}</p>
      </div>

      <div className="shop-toolbar">
        <div className="search-box shop-search">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder={t.searchPh}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="pills">
        <button
          type="button"
          className={'pill' + (activeCat === 'all' ? ' active' : '')}
          onClick={() => setActiveCat('all')}
        >
          {t.all}
        </button>
        {categories.map((c) => (
          <button
            type="button"
            key={c.id}
            className={'pill' + (activeCat === c.id ? ' active' : '')}
            onClick={() => setActiveCat(c.id)}
          >
            {c.emoji} {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="muted">…</p>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <p>{t.emptyText}</p>
        </div>
      ) : (
        <div className="product-grid">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
