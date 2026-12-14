import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, loadLS } from '../api.js';
import { UI } from '../i18n.js';
import { applyAppearance } from '../appearance.js';

const ShopContext = createContext(null);

export const THEMES = [
  { id: 'light', label: 'Blush', dot: '#e75480' },
  { id: 'dark', label: 'Midnight', dot: '#241b29' },
  { id: 'rose', label: 'Rose', dot: '#d64570' },
  { id: 'lavender', label: 'Lavender', dot: '#7c5cd6' },
  { id: 'sage', label: 'Sage', dot: '#5f8f74' },
];

export function useShop() {
  return useContext(ShopContext);
}

export function ShopProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    return fromUrl === 'fa' || fromUrl === 'en'
      ? fromUrl
      : localStorage.getItem('glowLang') || 'en';
  });
  const [theme, setThemeState] = useState(() => localStorage.getItem('glowTheme') || 'light');
  const [home, setHome] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState(() => loadLS('glowCart', {}));
  const [wishlist, setWishlist] = useState(() => loadLS('glowWish', []));
  const [user, setUser] = useState(null);
  const [toast, setToast] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickId, setQuickId] = useState(null);

  const t = UI[lang];

  function showToast(msg) {
    setToast({ msg, n: Date.now() });
  }

  function setLang(next) {
    setLangState(next);
  }

  function setTheme(next) {
    setThemeState(next);
  }

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    localStorage.setItem('glowLang', lang);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    window.history.replaceState(null, '', url.toString());

    let cancelled = false;
    setLoading(true);
    Promise.all([
      api('/api/categories?lang=' + lang),
      api('/api/products?lang=' + lang),
      api('/api/home?lang=' + lang),
    ])
      .then(([cats, prods, homeData]) => {
        if (!cancelled) {
          setCategories(cats);
          setProducts(prods);
          setHome(homeData);
          applyAppearance(homeData);
        }
      })
      .catch(() => showToast('Failed to load data'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('glowTheme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('glowCart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('glowWish', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    api('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
  }, []);

  const cartEntries = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({ product: products.find((p) => p.id === Number(id)), qty }))
        .filter((e) => e.product),
    [cart, products]
  );
  const cartCount = cartEntries.reduce((s, e) => s + e.qty, 0);
  const cartTotal = cartEntries.reduce((s, e) => s + e.product.price * e.qty, 0);

  function addToCart(id, qty = 1) {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + qty }));
    showToast(t.added);
  }

  function changeQty(id, delta) {
    setCart((c) => {
      const next = { ...c };
      const n = (next[id] || 0) + delta;
      if (n <= 0) delete next[id];
      else next[id] = n;
      return next;
    });
  }

  function removeItem(id) {
    setCart((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });
  }

  function toggleWish(id) {
    setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
  }

  function refreshHome() {
    return api('/api/home?lang=' + lang)
      .then((data) => {
        setHome(data);
        applyAppearance(data);
      })
      .catch(() => {});
  }

  useEffect(() => {
    function reload() {
      if (document.visibilityState === 'visible') refreshHome();
    }
    window.addEventListener('focus', reload);
    document.addEventListener('visibilitychange', reload);
    return () => {
      window.removeEventListener('focus', reload);
      document.removeEventListener('visibilitychange', reload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  async function login(phone, password) {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password }),
    });
    setUser(res.user);
    return res;
  }

  async function register(data) {
    const res = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setUser(res.user);
    return res;
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setUser(null);
  }

  const value = {
    lang,
    setLang,
    t,
    theme,
    setTheme,
    categories,
    products,
    home,
    refreshHome,
    loading,
    cart,
    cartEntries,
    cartCount,
    cartTotal,
    addToCart,
    changeQty,
    removeItem,
    wishlist,
    toggleWish,
    user,
    login,
    register,
    logout,
    toast,
    showToast,
    cartOpen,
    setCartOpen,
    quickId,
    setQuickId,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
