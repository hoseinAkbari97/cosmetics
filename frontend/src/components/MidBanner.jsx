import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';

function linkTarget(item, products, categories) {
  if (!item || item.link_type === 'none' || !item.link_value) return null;
  if (item.link_type === 'product') {
    return products.some((p) => String(p.id) === String(item.link_value)) ? '/product/' + item.link_value : null;
  }
  if (item.link_type === 'category') {
    return categories.some((c) => c.id === item.link_value) ? '/shop?cat=' + item.link_value : null;
  }
  if (item.link_type === 'page') return item.link_value;
  if (item.link_type === 'custom') return item.link_value;
  return null;
}

export default function MidBanner({ home, lang, t }) {
  const { products, categories } = useShop();
  const images = (home?.banner_media || []).filter((m) => m && m.url);
  const intervalMs = Math.max(2, Number(home?.banner_interval) || 5) * 1000;
  const bannerHeight = Math.max(120, Math.min(900, Number(home?.banner_height) || 280));
  const bannerWidthRaw = Number(home?.banner_width);
  const bannerWidth = Number.isFinite(bannerWidthRaw) && bannerWidthRaw > 0 ? Math.max(40, Math.min(100, bannerWidthRaw)) : 100;
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [tickReset, setTickReset] = useState(0);

  useEffect(() => {
    if (images.length && !started) {
      setIndex(Math.floor(Math.random() * images.length));
      setStarted(true);
    }
  }, [images.length, started]);

  useEffect(() => {
    if (images.length && index >= images.length) {
      setIndex(Math.floor(Math.random() * images.length));
    }
  }, [images.length, index]);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % images.length), intervalMs);
    return () => clearInterval(id);
  }, [images.length, intervalMs, tickReset]);

  const title = lang === 'en' ? home?.banner_title_en : home?.banner_title_fa;
  const sub = lang === 'en' ? home?.banner_sub_en : home?.banner_sub_fa;
  if (!images.length && !title && !sub) return null;

  const current = images.length ? images[Math.min(index, images.length - 1)] : null;
  const target = linkTarget(current, products, categories);
  const external = target && /^https?:\/\//.test(target);

  const bg = current ? (
    <div className={'banner-bg-img' + (target ? ' linked' : '')} key={index} style={{ backgroundImage: 'url(' + current.url + ')' }} aria-hidden="true" />
  ) : null;

  const inner = (
    <>
      {bg}
      {current && <div className="hero-overlay" aria-hidden="true" />}
      <div className="hero-inner">
        {title ? <h2 className="hero-text" dir={lang === 'fa' ? 'rtl' : undefined}>{title}</h2> : null}
        {sub ? <p className="hero-text-sub" dir={lang === 'fa' ? 'rtl' : undefined}>{sub}</p> : null}
        {images.length > 1 && (
          <div className="hero-dots">
            {images.map((m, i) => (
              <button type="button" key={m.url + i} className={'hero-dot' + (i === index ? ' active' : '')} aria-label={'Banner ' + (i + 1)} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIndex(i); setTickReset((v) => v + 1); }} />
            ))}
          </div>
        )}
      </div>
    </>
  );

  return (
    <section className="mid-banner" style={{ minHeight: bannerHeight, width: bannerWidth + '%', marginLeft: 'auto', marginRight: 'auto' }}>
      {target ? (
        external ? (
          <a className="banner-link" href={target} target="_blank" rel="noreferrer">{inner}</a>
        ) : (
          <Link className="banner-link" to={target}>{inner}</Link>
        )
      ) : (
        inner
      )}
    </section>
  );
}

export function heroLinkTarget(item, products, categories) {
  return linkTarget(item, products, categories);
}
