import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import MidBanner, { heroLinkTarget } from '../components/MidBanner.jsx';


function useDragScroll() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let down = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;
    function onDown(e) {
      down = true;
      moved = false;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      el.classList.add('dragging');
    }
    function onMove(e) {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      el.scrollLeft = startScroll - dx;
    }
    function onUp() {
      down = false;
      el.classList.remove('dragging');
      if (moved) {
        const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
        el.addEventListener('click', stop, { capture: true, once: true });
        setTimeout(() => el.removeEventListener('click', stop, { capture: true }), 50);
      }
    }
    function onWheel(e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (el.scrollWidth <= el.clientWidth) return;
      const max = el.scrollWidth - el.clientWidth;
      const atStart = el.scrollLeft <= 0;
      const atEnd = Math.abs(el.scrollLeft) >= max - 1;
      if ((e.deltaY > 0 && atEnd) || (e.deltaY < 0 && atStart)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  }, []);
  return ref;
}

export default function HomePage() {
  const { t, categories, products, loading, home, lang } = useShop();
  const featured = products.slice(0, 8);
  const heroImages = (home?.hero_media || []).filter((m) => m && m.url);
  const intervalMs = Math.max(2, Number(home?.hero_interval) || 5) * 1000;
  const [heroIndex, setHeroIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [tickReset, setTickReset] = useState(0);

  // Pick a random slide when images first appear (each refresh).
  useEffect(() => {
    if (heroImages.length && !started) {
      setHeroIndex(Math.floor(Math.random() * heroImages.length));
      setStarted(true);
    }
  }, [heroImages.length, started]);

  // Keep the index in a valid range if the image list changes.
  useEffect(() => {
    if (heroImages.length && heroIndex >= heroImages.length) {
      setHeroIndex(Math.floor(Math.random() * heroImages.length));
    }
  }, [heroImages.length, heroIndex]);

  useEffect(() => {
    if (heroImages.length < 2) return;
    const id = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroImages.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [heroImages.length, intervalMs, tickReset]);

  const catRowRef = useDragScroll();

  const hero = heroImages.length ? heroImages[Math.min(heroIndex, heroImages.length - 1)] : null;
  const heroTarget = heroLinkTarget(hero, products, categories);
  const heroExternal = heroTarget && /^https?:\/\//.test(heroTarget);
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
            className={'hero-bg-img' + (heroTarget ? ' linked' : '')}
            key={heroIndex}
            style={{ backgroundImage: 'url(' + hero.url + ')' }}
            aria-hidden="true"
          />
        )}
        {heroTarget && (
          heroExternal ? (
            <a className="hero-img-link" href={heroTarget} target="_blank" rel="noreferrer" aria-label="Open link" />
          ) : (
            <Link className="hero-img-link" to={heroTarget} aria-label="Open link" />
          )
        )}
        {hero && <div className="hero-overlay" aria-hidden="true" />}
        <div className="hero-inner">
          {/* Admin hero text: show only the current language. Empty = show nothing. */}
          {lang === 'en' ? (
            home?.hero_title_en ? <h1 className="hero-text">{home.hero_title_en}</h1> : null
          ) : (
            home?.hero_title_fa ? <h1 className="hero-text" dir="rtl">{home.hero_title_fa}</h1> : null
          )}
          {lang === 'en' ? (
            home?.hero_sub_en ? <p className="hero-text-sub">{home.hero_sub_en}</p> : null
          ) : (
            home?.hero_sub_fa ? <p className="hero-text-sub" dir="rtl">{home.hero_sub_fa}</p> : null
          )}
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
                  onClick={() => { setHeroIndex(i); setTickReset((v) => v + 1); }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="page">
        <div className="section-head">
          <h2>{t.catTitle}</h2>
          <p>{t.catSub}</p>
        </div>
        <div className="category-tiles-row" ref={catRowRef}>
          {categories.map((c) => (
            <Link key={c.id} className="category-tile" to={'/shop?cat=' + c.id}>
              <span className={'category-tile-media media-' + c.id}>
                {c.media?.length ? (
                  <img src={c.media[0].url} alt={c.name} loading="lazy" />
                ) : (
                  <span className="category-tile-emoji">{c.emoji || ''}</span>
                )}
              </span>
              <span className="category-tile-name">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <MidBanner home={home} lang={lang} t={t} />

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
