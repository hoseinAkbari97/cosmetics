import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtPrice, stars } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';
import Gallery from '../components/Gallery.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Comments from '../components/Comments.jsx';

export default function ProductPage() {
  const { id } = useParams();
  const { products, lang, t, addToCart, toggleWish, wishlist, loading } = useShop();
  const [fetched, setFetched] = useState(null);
  const [error, setError] = useState(false);

  const product = products.find((p) => p.id === Number(id)) || fetched;

  useEffect(() => {
    setError(false);
    if (!id) return;
    if (products.find((p) => p.id === Number(id))) {
      setFetched(null);
      return;
    }
    if (loading) return;
    let cancelled = false;
    api('/api/products/' + id + '?lang=' + lang)
      .then((p) => {
        if (!cancelled) setFetched(p);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, lang, products, loading]);

  if (error) {
    return (
      <div className="page">
        <p className="muted">{t.notFound}</p>
        <Link className="back-link-inline" to="/shop">
          {t.backToShop}
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page">
        <p className="muted">…</p>
      </div>
    );
  }

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="page">
      <Link className="back-link-inline" to="/shop">
        {t.backToShop}
      </Link>

      <div className="product-layout">
        <Gallery
          media={product.media || []}
          emoji={product.emoji}
          category={product.category}
          className="product-gallery"
        />
        <div className="product-info">
          <span className="card-cat">{product.category_name}</span>
          <h1>{product.name}</h1>
          <div className="stars">
            {stars(product.rating)}
            <span>{product.rating.toFixed(1)}</span>
          </div>
          <div className="price-row big">
            <span className="price">{fmtPrice(product.price, lang)}</span>
            {product.old_price && <span className="old">{fmtPrice(product.old_price, lang)}</span>}
          </div>
          <p className="product-desc">{product.desc}</p>
          <div className="product-actions">
            <button className="btn btn-primary" onClick={() => addToCart(product.id)}>
              {t.addToCart}
            </button>
            <button
              className={'btn btn-ghost wish-btn' + (wishlist.includes(product.id) ? ' active' : '')}
              onClick={() => toggleWish(product.id)}
              aria-label="wish"
            >
              ♥
            </button>
          </div>
        </div>
      </div>

      <Comments product={product} />

      {related.length > 0 && (
        <section className="related">
          <div className="section-head">
            <h2>{t.relatedTitle}</h2>
          </div>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
