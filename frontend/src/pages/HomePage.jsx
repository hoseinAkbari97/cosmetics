import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function HomePage() {
  const { t, categories, products, loading } = useShop();
  const featured = products.slice(0, 8);

  return (
    <div>
      <section className="hero">
        <div className="hero-inner">
          <h1>{t.heroTitle}</h1>
          <p>{t.heroSub}</p>
          <div className="hero-cta">
            <Link className="btn btn-primary" to="/shop">
              {t.heroCta1}
            </Link>
            <Link className="btn btn-ghost" to="/blog">
              {t.heroCta2}
            </Link>
          </div>
          <div className="hero-deco" aria-hidden="true">
            <span>💇‍♀️</span>
            <span>🧴</span>
            <span>💄</span>
            <span>🌸</span>
          </div>
        </div>
      </section>

      <section className="page">
        <div className="section-head">
          <h2>{t.catTitle}</h2>
          <p>{t.catSub}</p>
        </div>
        <div className="category-tiles">
          {categories.map((c) => (
            <Link key={c.id} className="category-tile" to={'/shop?cat=' + c.id}>
              <span className={'category-tile-media media-' + c.id}>
                {c.media?.length ? (
                  <img src={c.media[0].url} alt={c.name} loading="lazy" />
                ) : (
                  <span className="category-tile-emoji">{c.emoji}</span>
                )}
              </span>
              <span className="category-tile-name">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="page">
        <div className="section-head">
          <h2>{t.featuredTitle}</h2>
          <p>{t.featuredSub}</p>
        </div>
        {loading ? (
          <p className="muted">…</p>
        ) : (
          <div className="product-grid">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="features">
        <div className="feature-card">
          <div className="feature-icon">🚚</div>
          <h3>{t.f1t}</h3>
          <p>{t.f1d}</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">↩️</div>
          <h3>{t.f2t}</h3>
          <p>{t.f2d}</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">🛡️</div>
          <h3>{t.f3t}</h3>
          <p>{t.f3d}</p>
        </div>
      </section>
    </div>
  );
}
