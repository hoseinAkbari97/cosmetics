import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fmtPrice } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function ShopPage() {
  const { t, lang, categories, products, loading } = useShop();
  const [params] = useSearchParams();
  const qs = params.toString();
  const [activeCat, setActiveCat] = useState(params.get('cat') || 'all');
  const [query, setQuery] = useState(params.get('q') || '');
  const [minPrice, setMinPrice] = useState(params.get('min') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('max') || '');
  const [saleOnly, setSaleOnly] = useState(params.get('sale') === '1');
  const [sort, setSort] = useState(params.get('sort') || 'newest');

  useEffect(() => {
    setActiveCat(params.get('cat') || 'all');
    setQuery(params.get('q') || '');
  }, [qs]);

  const prices = products.map((p) => p.price);
  const boundMin = prices.length ? Math.min(...prices) : 0;
  const boundMax = prices.length ? Math.max(...prices) : 0;
  const step = Math.max(100000, Math.round((boundMax - boundMin) / 4 / 100000) * 100000);
  const buckets =
    boundMax > boundMin
      ? [0, 1, 2, 3].map((i) => ({
          lo: boundMin + step * i,
          hi: i === 3 ? boundMax : Math.min(boundMax, boundMin + step * (i + 1) - 1),
        }))
      : [];
  const inBucket = (b) => minPrice === String(b.lo) && maxPrice === String(b.hi);

  const lower = query.trim().toLowerCase();
  const min = minPrice === '' ? null : Number(minPrice);
  const max = maxPrice === '' ? null : Number(maxPrice);

  const visible = products
    .filter(
      (p) =>
        (activeCat === 'all' || p.category === activeCat) &&
        (min === null || Number.isNaN(min) || p.price >= min) &&
        (max === null || Number.isNaN(max) || p.price <= max) &&
        (!saleOnly || Boolean(p.old_price)) &&
        (!lower ||
          p.name.toLowerCase().includes(lower) ||
          p.desc.toLowerCase().includes(lower) ||
          p.category_name.toLowerCase().includes(lower))
    )
    .sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price;
      if (sort === 'price-desc') return b.price - a.price;
      if (sort === 'rating') return b.rating - a.rating;
      return b.id - a.id;
    });

  function clearFilters() {
    setActiveCat('all');
    setQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSaleOnly(false);
    setSort('newest');
  }

  return (
    <div className="page">
      <div className="section-head">
        <h2>{t.shopTitle}</h2>
        <p>{t.shopSub}</p>
      </div>

      <div className="shop-layout">
        <aside className="filters">
          <div className="filter-head">
            <strong>{t.filters}</strong>
            <button type="button" className="clear-filters" onClick={clearFilters}>
              {t.clearFilters}
            </button>
          </div>

          <div className="filter-block">
            <span className="filter-label">{t.categoryFilter}</span>
            <label className="filter-radio">
              <input
                type="radio"
                name="cat"
                checked={activeCat === 'all'}
                onChange={() => setActiveCat('all')}
              />
              <span>{t.all}</span>
              <span className="filter-count">{products.length}</span>
            </label>
            {categories.map((c) => (
              <label className="filter-radio" key={c.id}>
                <input
                  type="radio"
                  name="cat"
                  checked={activeCat === c.id}
                  onChange={() => setActiveCat(c.id)}
                />
                <span>
                  {c.emoji ? c.emoji + ' ' : ''}{c.name}
                </span>
                <span className="filter-count">
                  {products.filter((p) => p.category === c.id).length}
                </span>
              </label>
            ))}
          </div>

          <div className="filter-block">
            <span className="filter-label">{t.priceFilter}</span>
            {buckets.length > 0 && (
              <div className="price-chips">
                <button
                  type="button"
                  className={'price-chip' + (minPrice === '' && maxPrice === '' ? ' active' : '')}
                  onClick={() => {
                    setMinPrice('');
                    setMaxPrice('');
                  }}
                >
                  {t.all}
                </button>
                {buckets.map((b, i) => (
                  <button
                    type="button"
                    key={i}
                    className={'price-chip' + (inBucket(b) ? ' active' : '')}
                    onClick={() => {
                      setMinPrice(String(b.lo));
                      setMaxPrice(String(b.hi));
                    }}
                  >
                    {fmtPrice(b.lo, lang)} – {fmtPrice(b.hi, lang)}
                  </button>
                ))}
              </div>
            )}
            <div className="price-row">
              <input
                type="number"
                min="0"
                step="10000"
                placeholder={t.minPrice}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                min="0"
                step="10000"
                placeholder={t.maxPrice}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <label className="filter-check">
            <input type="checkbox" checked={saleOnly} onChange={(e) => setSaleOnly(e.target.checked)} />
            <span>{t.onlySale}</span>
            <span className="filter-count">{products.filter((p) => p.old_price).length}</span>
          </label>
        </aside>

        <div className="shop-main">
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
            <label className="sort-box">
              <span>{t.sortBy}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">{t.sortNewest}</option>
                <option value="price-asc">{t.sortPriceLow}</option>
                <option value="price-desc">{t.sortPriceHigh}</option>
                <option value="rating">{t.sortRating}</option>
              </select>
            </label>
          </div>

          <p className="results-count">
            {visible.length} {t.resultsWord}
          </p>

          {loading ? (
            <p className="muted">…</p>
          ) : visible.length === 0 ? (
            <div className="empty-state">
              <p>{t.noProducts}</p>
            </div>
          ) : (
            <div className="product-grid">
              {visible.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
