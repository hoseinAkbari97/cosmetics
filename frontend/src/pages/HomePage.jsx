import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';

export default function HomePage() {
  const { t, categories, products, loading, home } = useShop();
  const featured = products.slice(0, 8);
  const heroImages = (home?.hero_media || []).filter((m) => m && m.url);
  const intervalMs = Math.max(2, Number(home?.hero_interval) || 5) * 1000;
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    setHeroIndex(0);
  }, [home?.hero_media]);

  useEffect(() => {
    if (heroImages.length < 2) return;
    const id = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroImages.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [heroImages.length, intervalMs]);

  const hero = heroImages.length ? heroImages[Math.min(heroIndex, heroImages.length - 1)] : null;
  const features = home?.features?.length
    ? home.features
    : [
        { emoji: '🚚', image: null, title: t.f1t, desc: t.f1d },
        { emoji: '↩️', image: null, title: t.f2t, desc: t.f2d },
        { emoji: '🛡️', image: null, title: t.f3t, desc: t.f3d },
      ];

  return (
    <div>
      <section className={'hero' + (hero ? ' hero-bg' : '')}>
        {hero && (
          <div
            className="hero-bg-img"
            key={heroIndex}
            style={{ backgroundImage: 'url(' + hero.url + ')' }}
            aria-hidden="true"
          />
        )}
        {hero && <div className="hero-overlay" aria-hidden="true" />}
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
          {heroImages.length > 1 && (
            <div className="hero-dots">
              {heroImages.map((m, i) => (
                <button
                  type="button"
                  key={m.url + i}
                  className={'hero-dot' + (i === heroIndex ? ' active' : '')}
                  aria-label={'Background ' + (i + 1)}
                  onClick={() => setHeroIndex(i)}
                />
              ))}
            </div>
          )}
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
        {features.map((f, i) => (
          <div className="feature-card" key={i}>
            <div className="feature-icon">
              {f.image ? <img src={f.image.url} alt="" /> : f.emoji}
            </div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
