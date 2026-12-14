import { useEffect, useState } from 'react';
import { fmtPrice, stars } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';

export default function ProductCard({ product: p }) {
  const { lang, t, addToCart, toggleWish, wishlist, setQuickId } = useShop();
  const [failed, setFailed] = useState({});

  useEffect(() => {
    setFailed({});
  }, [p.id]);

  const media = p.media || [];
  const image = media.find((m) => m.type === 'image' && !failed[m.url]);
  const video = media.find((m) => m.type === 'video' && !failed[m.url]);

  return (
    <article className="card" onClick={() => setQuickId(p.id)}>
      <div className={'card-media media-' + p.category}>
        {image ? (
          <img
            className="card-media-el"
            src={image.url}
            alt={p.name}
            loading="lazy"
            onError={() => setFailed((f) => ({ ...f, [image.url]: true }))}
          />
        ) : video ? (
          <video
            className="card-media-el"
            src={video.url}
            muted
            playsInline
            preload="metadata"
            onError={() => setFailed((f) => ({ ...f, [video.url]: true }))}
          />
        ) : (
          <span className="card-emoji">{p.emoji || ''}</span>
        )}
        {p.badge && <span className="badge">{p.badge}</span>}
        <button
          type="button"
          className={'wish' + (wishlist.includes(p.id) ? ' active' : '')}
          aria-label="wish"
          onClick={(e) => {
            e.stopPropagation();
            toggleWish(p.id);
          }}
        >
          ♥
        </button>
      </div>
      <div className="card-body">
        <span className="card-cat">{p.category_name}</span>
        <h3>{p.name}</h3>
        <div className="stars">
          {stars(p.rating)}
          <span>{p.rating.toFixed(1)}</span>
        </div>
        <div className="price-row">
          <span className="price">{fmtPrice(p.price, lang)}</span>
          {p.old_price && <span className="old">{fmtPrice(p.old_price, lang)}</span>}
        </div>
        <button
          type="button"
          className="add-btn"
          onClick={(e) => {
            e.stopPropagation();
            addToCart(p.id);
          }}
        >
          {t.addToCart}
        </button>
      </div>
    </article>
  );
}
