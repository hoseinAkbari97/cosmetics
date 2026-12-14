import { fmtPrice, stars } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';

export default function ProductCard({ product: p }) {
  const { lang, t, addToCart, toggleWish, wishlist, setQuickId } = useShop();
  const first = p.media?.find((m) => m.type === 'image') || p.media?.[0];

  return (
    <article className="card" onClick={() => setQuickId(p.id)}>
      <div className={'card-media media-' + p.category}>
        {first ? (
          first.type === 'video' ? (
            <video className="card-media-el" src={first.url} muted playsInline preload="metadata" />
          ) : (
            <img className="card-media-el" src={first.url} alt={p.name} loading="lazy" />
          )
        ) : (
          <span className="card-emoji">{p.emoji}</span>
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
