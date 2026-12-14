import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtPrice } from '../api.js';
import { THEMES, useShop } from '../context/ShopContext.jsx';

function CartDrawer() {
  const { lang, t, cartEntries, cartTotal, changeQty, removeItem, cartOpen, setCartOpen, showToast } =
    useShop();

  return (
    <>
      <div className={'overlay' + (cartOpen ? ' show' : '')} onClick={() => setCartOpen(false)} />
      <aside className={'cart-drawer' + (cartOpen ? ' show' : '')} aria-label="Shopping cart">
        <div className="drawer-head">
          <h3>{t.cartTitle}</h3>
          <button className="close-btn" onClick={() => setCartOpen(false)} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="cart-items">
          {cartEntries.length === 0 && <p style={{ color: 'var(--muted)' }}>{t.cartEmpty}</p>}
          {cartEntries.map(({ product, qty }) => (
            <div className="cart-item" key={product.id}>
              {product.emoji && <span className="ci-emoji">{product.emoji}</span>}
              <div className="ci-info">
                <div className="ci-name">{product.name}</div>
                <div className="ci-price">{fmtPrice(product.price * qty, lang)}</div>
                <div className="ci-controls">
                  <button type="button" onClick={() => changeQty(product.id, -1)}>
                    −
                  </button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => changeQty(product.id, 1)}>
                    +
                  </button>
                </div>
              </div>
              <button className="ci-remove" onClick={() => removeItem(product.id)}>
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="cart-footer">
          <div className="cart-total">
            <span>{t.totalLabel}</span>
            <span>{fmtPrice(cartTotal, lang)}</span>
          </div>
          <button className="btn btn-primary" onClick={() => showToast(t.checkoutDemo)}>
            {t.checkoutBtn}
          </button>
        </div>
      </aside>
    </>
  );
}

function QuickView() {
  const { products, quickId, setQuickId, lang, t, addToCart } = useShop();
  const navigate = useNavigate();
  const qv = products.find((p) => p.id === quickId) || null;
  const [broken, setBroken] = useState({});

  useEffect(() => {
    setBroken({});
  }, [quickId]);

  const qvMedia = qv?.media || [];
  const qvImage = qvMedia.find((m) => m.type === 'image' && !broken[m.url]);
  const qvVideo = qvMedia.find((m) => m.type === 'video' && !broken[m.url]);

  return (
    <>
      <div className={'overlay' + (qv ? ' show' : '')} onClick={() => setQuickId(null)} />
      <div className={'quickview' + (qv ? ' show' : '')}>
        {qv && (
          <>
            <button className="close-btn qv-close" onClick={() => setQuickId(null)} aria-label="Close">
              ✕
            </button>
            <div className={'qv-media media-' + qv.category}>
              {qvImage ? (
                <img
                  className="qv-media-el"
                  src={qvImage.url}
                  alt={qv.name}
                  onError={() => setBroken((b) => ({ ...b, [qvImage.url]: true }))}
                />
              ) : qvVideo ? (
                <video
                  className="qv-media-el"
                  src={qvVideo.url}
                  controls
                  playsInline
                  onError={() => setBroken((b) => ({ ...b, [qvVideo.url]: true }))}
                />
              ) : (
                <span className="qv-emoji">{qv.emoji || ''}</span>
              )}
            </div>
            <div className="qv-info">
              <span className="qv-cat">{qv.category_name}</span>
              <h2>{qv.name}</h2>
              <div className="qv-rating">
                <span className="qv-price-main">{fmtPrice(qv.price, lang)}</span>
                {qv.old_price && <s>{fmtPrice(qv.old_price, lang)}</s>}
              </div>
              <p>{qv.desc}</p>
              <div className="qv-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    addToCart(qv.id);
                    setQuickId(null);
                  }}
                >
                  {t.qvAddBtn}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setQuickId(null);
                    navigate('/product/' + qv.id);
                  }}
                >
                  {t.viewDetails}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Header() {
  const { lang, setLang, t, cartCount, setCartOpen, user, logout, theme, setTheme, categories, products } =
    useShop();
  const [q, setQ] = useState('');
  const [themeOpen, setThemeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [hoverCat, setHoverCat] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!themeOpen && !accountOpen) return;
    const close = () => {
      setThemeOpen(false);
      setAccountOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [themeOpen, accountOpen]);

  function submitSearch(e) {
    e.preventDefault();
    navigate('/shop' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''));
  }

  const menuCat = hoverCat || categories[0]?.id || '';
  const menuProducts = products.filter((p) => p.category === menuCat).slice(0, 5);

  return (
    <>
      <div className="topbar">{t.topbar}</div>

      <header className="site-header">
        <Link className="logo" to="/">
          Glow<span>Beauty</span>
        </Link>
        <nav className="main-nav">
          <Link to="/">{t.navHome}</Link>
          <div
            className="nav-drop"
            onMouseEnter={() => {
              setProductsOpen(true);
              setHoverCat(categories[0]?.id || '');
            }}
            onMouseLeave={() => setProductsOpen(false)}
          >
            <Link
              to="/shop"
              className="nav-drop-link"
              onClick={() => setProductsOpen(false)}
              aria-haspopup="true"
              aria-expanded={productsOpen}
            >
              {t.navShop} <span className="caret">▾</span>
            </Link>
            {productsOpen && categories.length > 0 && (
              <div className="mega">
                <div className="mega-cats">
                  <span className="mega-title">{t.menuCats}</span>
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      to={'/shop?cat=' + c.id}
                      className={'mega-cat' + (menuCat === c.id ? ' active' : '')}
                      onMouseEnter={() => setHoverCat(c.id)}
                      onClick={() => setProductsOpen(false)}
                    >
                      <span>
                        {c.emoji ? c.emoji + ' ' : ''}{c.name}
                      </span>
                      <span className="mega-count">
                        {products.filter((p) => p.category === c.id).length}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mega-products">
                  {menuProducts.map((p) => (
                    <Link
                      key={p.id}
                      to={'/product/' + p.id}
                      className="mega-product"
                      onClick={() => setProductsOpen(false)}
                    >
                      {p.emoji && <span className="mp-emoji">{p.emoji}</span>}
                      <span className="mp-info">
                        <strong>{p.name}</strong>
                        <small>{fmtPrice(p.price, lang)}</small>
                      </span>
                    </Link>
                  ))}
                  <Link
                    to={'/shop?cat=' + menuCat}
                    className="mega-all"
                    onClick={() => setProductsOpen(false)}
                  >
                    {t.all} →
                  </Link>
                </div>
              </div>
            )}
          </div>
          <Link to="/blog">{t.navBlog}</Link>
          <Link to="/about">{t.navAbout}</Link>
          <Link to="/contact">{t.navContact}</Link>
        </nav>
        <div className="header-actions">
          <form className="search-box" onSubmit={submitSearch}>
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
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </form>

          <div className="menu-wrap" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-action"
              aria-label="Theme"
              onClick={() => {
                setThemeOpen((o) => !o);
                setAccountOpen(false);
              }}
            >
              🎨
            </button>
            {themeOpen && (
              <div className="theme-menu">
                {THEMES.map((th) => (
                  <button
                    type="button"
                    key={th.id}
                    className={'theme-option' + (theme === th.id ? ' active' : '')}
                    onClick={() => {
                      setTheme(th.id);
                      setThemeOpen(false);
                    }}
                  >
                    <span className="theme-dot" style={{ background: th.dot }} />
                    {th.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lang-switch">
            <button
              type="button"
              className={'lang-btn' + (lang === 'en' ? ' active' : '')}
              onClick={() => setLang('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={'lang-btn' + (lang === 'fa' ? ' active' : '')}
              onClick={() => setLang('fa')}
            >
              فارسی
            </button>
          </div>

          {user ? (
            <div className="menu-wrap" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="account-btn"
                onClick={() => {
                  setAccountOpen((o) => !o);
                  setThemeOpen(false);
                }}
              >
                <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="account-name">{user.name}</span>
              </button>
              {accountOpen && (
                <div className="theme-menu account-menu">
                  <div className="account-email">{user.email || user.phone}</div>
                  <button
                    type="button"
                    className="theme-option"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                    }}
                  >
                    {t.signOut}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link className="account-btn" to="/login">
              <span className="avatar">👤</span>
              <span className="account-name">{t.signIn}</span>
            </Link>
          )}

          <button type="button" className="cart-btn" onClick={() => setCartOpen(true)} aria-label="Cart">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            <span className="cart-badge">{cartCount}</span>
          </button>
        </div>
      </header>
    </>
  );
}

function Footer() {
  const { t } = useShop();
  return (
    <footer className="footer">
      <div className="logo">
        Glow<span>Beauty</span>
      </div>
      <nav className="footer-nav">
        <Link to="/shop">{t.navShop}</Link>
        <Link to="/blog">{t.navBlog}</Link>
        <Link to="/about">{t.navAbout}</Link>
        <Link to="/contact">{t.navContact}</Link>
        <Link to="/login">{t.signIn}</Link>
      </nav>
      <p>{t.footerText}</p>
      <Link className="admin-link" to="/admin">
        Admin
      </Link>
    </footer>
  );
}

function Toast() {
  const { toast } = useShop();
  return <div className={'toast' + (toast ? ' show' : '')}>{toast?.msg || ''}</div>;
}

export default function Layout({ children }) {
  return (
    <div>
      <Header />
      <main className="page-main">{children}</main>
      <Footer />
      <CartDrawer />
      <QuickView />
      <Toast />
    </div>
  );
}
