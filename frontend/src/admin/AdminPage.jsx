import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtPrice, uploadMedia } from '../api.js';
import { FONT_EN_OPTIONS, FONT_FA_OPTIONS, applyAppearance } from '../appearance.js';
import { ADMIN_UI } from '../adminI18n.js';
import { THEMES, useShop } from '../context/ShopContext.jsx';

const EMPTY_PRODUCT = {
  id: null,
  nameEn: '',
  nameFa: '',
  descEn: '',
  descFa: '',
  category: '',
  price: '',
  oldPrice: '',
  rating: '4.5',
  emoji: '',
  badge: '',
  media: [],
  commentsEnabled: true,
};

const EMPTY_CATEGORY = { id: null, en: '', fa: '', emoji: '', media: [], commentsEnabled: true };

function LangSwitch() {
  const { lang, setLang } = useShop();
  return (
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
  );
}

function ThemePicker() {
  const { lang, theme, setTheme } = useShop();
  const a = ADMIN_UI[lang];
  const names = {
    light: a.themeBlush,
    dark: a.themeMidnight,
    rose: a.themeRose,
    lavender: a.themeLavender,
    sage: a.themeSage,
  };
  return (
    <div className="admin-theme">
      <span className="admin-theme-label">{a.theme}</span>
      <div className="lang-switch">
        {THEMES.map((th) => (
          <button
            type="button"
            key={th.id}
            title={names[th.id]}
            className={'lang-btn' + (theme === th.id ? ' active' : '')}
            onClick={() => setTheme(th.id)}
          >
            <span className="theme-dot" style={{ background: th.dot }} />
            {names[th.id]}
          </button>
        ))}
      </div>
    </div>
  );
}

function ImagePick({ value, onChange, a }) {
  const [url, setUrl] = useState('');
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  async function uploadFiles(list) {
    const file = list && list[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const item = await uploadMedia(file);
      onChange({ type: 'image', url: item.url });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="image-pick">
      {value?.url && (
        <div className="image-pick-preview">
          <img src={value.url} alt="" />
          <button type="button" className="icon-btn danger" onClick={() => onChange(null)}>
            {a.remove}
          </button>
        </div>
      )}
      <div
        className={'drop-zone' + (drag ? ' drag' : '') + (uploading ? ' busy' : '')}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => {
          if (!uploading) inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            uploadFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="drop-icon">🖼️</span>
        <strong>{uploading ? a.uploading : a.dropHint}</strong>
        <button
          type="button"
          className="btn-ghost drop-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (!uploading) inputRef.current?.click();
          }}
        >
          {a.chooseFiles}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="media-add-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            if (!url.trim()) return;
            onChange({ type: 'image', url: url.trim() });
            setUrl('');
          }}
        >
          {a.add}
        </button>
      </div>
    </div>
  );
}

function MultiImagePick({ value = [], onChange, a, products = [], categories = [] }) {
  const [url, setUrl] = useState('');
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  async function uploadFiles(list) {
    const files = Array.from(list || []);
    if (!files.length) return;
    setError('');
    setUploading(true);
    try {
      const added = [];
      for (const f of files) {
        const item = await uploadMedia(f);
        added.push({ type: 'image', url: item.url, link_type: 'none', link_value: '' });
      }
      onChange([...value, ...added]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function patch(i2, patchObj) {
    onChange(value.map((m, k) => (k === i2 ? { ...m, ...patchObj } : m)));
  }

  return (
    <div className="image-pick">
      {value.length > 0 && (
        <div className="image-grid">
          {value.map((m, i) => (
            <div className="image-grid-item linked-item" key={m.url + i}>
              <img src={m.url} alt="" />
              <div className="link-row">
                <select value={m.link_type || 'none'} onChange={(e) => patch(i, { link_type: e.target.value, link_value: '' })}>
                  <option value="none">{a.linkNone}</option>
                  <option value="product">{a.linkProduct}</option>
                  <option value="category">{a.linkCategory}</option>
                  <option value="page">{a.linkPage}</option>
                  <option value="custom">{a.linkCustom}</option>
                </select>
                {m.link_type === 'product' && (
                  <select value={m.link_value || ''} onChange={(e) => patch(i, { link_value: e.target.value })}>
                    <option value="">—</option>
                    {products.map((pr) => <option key={pr.id} value={String(pr.id)}>{pr.name.en}</option>)}
                  </select>
                )}
                {m.link_type === 'category' && (
                  <select value={m.link_value || ''} onChange={(e) => patch(i, { link_value: e.target.value })}>
                    <option value="">—</option>
                    {categories.map((ct) => <option key={ct.id} value={ct.id}>{ct.en}</option>)}
                  </select>
                )}
                {m.link_type === 'page' && (
                  <select value={m.link_value || ''} onChange={(e) => patch(i, { link_value: e.target.value })}>
                    <option value="">—</option>
                    <option value="/shop">/shop</option>
                    <option value="/blog">/blog</option>
                    <option value="/contact">/contact</option>
                    <option value="/about">/about</option>
                    <option value="/">/</option>
                  </select>
                )}
                {m.link_type === 'custom' && (
                  <input value={m.link_value || ''} onChange={(e) => patch(i, { link_value: e.target.value })} placeholder="https://..." />
                )}
              </div>
              <button type="button" className="icon-btn danger" onClick={() => onChange(value.filter((_, k) => k !== i))}>
                {a.remove}
              </button>
            </div>
          ))}
        </div>
      )}
      <div
        className={'drop-zone' + (drag ? ' drag' : '') + (uploading ? ' busy' : '')}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); uploadFiles(e.dataTransfer.files); }}
        onClick={() => { if (!uploading) inputRef.current?.click(); }}
      >
        <input ref={inputRef} type="file" accept="image/*" multiple onChange={(e) => { uploadFiles(e.target.files); e.target.value = ''; }} />
        <span className="drop-icon">🖼️</span>
        <strong>{uploading ? a.uploading : a.dropHint}</strong>
        <button type="button" className="btn-ghost drop-btn" onClick={(e) => { e.stopPropagation(); if (!uploading) inputRef.current?.click(); }}>
          {a.chooseFiles}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="media-add-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        <button type="button" className="btn-primary" onClick={() => { if (!url.trim()) return; onChange([...value, { type: 'image', url: url.trim(), link_type: 'none', link_value: '' }]); setUrl(''); }}>
          {a.add}
        </button>
      </div>
    </div>
  );
}

function MediaEditor({ media, onChange, a }) {
  const [url, setUrl] = useState('');
  const [type, setType] = useState('image');
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  function add() {
    if (!url.trim()) return;
    onChange([...media, { type, url: url.trim() }]);
    setUrl('');
  }

  async function uploadFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setError('');
    setUploading(true);
    try {
      const added = [];
      for (const f of files) {
        const item = await uploadMedia(f);
        added.push({ type: item.type, url: item.url });
      }
      onChange([...media, ...added]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="media-editor">
      <span className="media-hint">{a.mediaHint}</span>
      <div
        className={'drop-zone' + (drag ? ' drag' : '') + (uploading ? ' busy' : '')}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => {
          if (!uploading) inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={(e) => {
            uploadFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="drop-icon">🖼️</span>
        <strong>{uploading ? a.uploading : a.dropHint}</strong>
        <button
          type="button"
          className="btn-ghost drop-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (!uploading) inputRef.current?.click();
          }}
        >
          {a.chooseFiles}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="media-add-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="image">{a.image}</option>
          <option value="video">{a.video}</option>
        </select>
        <button className="btn-primary" type="button" onClick={add}>
          {a.add}
        </button>
      </div>
      {media.length > 0 && (
        <div className="media-list">
          {media.map((m, i) => (
            <div className="media-item" key={i}>
              <span className="media-type">{m.type === 'video' ? a.video : a.image}</span>
              <span className="media-url">{m.url}</span>
              <button type="button" onClick={() => onChange(media.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


function BannerPreview({ homeSettings, a, lang }) {
  const images = (homeSettings?.banner_media || []).filter((m) => m && m.url);
  const interval = Math.max(2, Number(homeSettings?.banner_interval) || 5) * 1000;
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (images.length < 2) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % images.length), interval);
    return () => clearInterval(id);
  }, [images.length, interval]);
  const safeIndex = images.length ? Math.min(index, images.length - 1) : 0;
  const current = images[safeIndex] || null;
  const widthPct = Math.max(40, Math.min(100, Number(homeSettings?.banner_width ?? 100) || 100));
  const heightPx = Math.max(120, Math.min(900, Number(homeSettings?.banner_height) || 280));
  const boxHeight = Math.max(70, Math.min(360, Math.round(heightPx * 0.45)));
  const title = lang === 'fa' ? homeSettings?.banner_title_fa : homeSettings?.banner_title_en;
  const sub = lang === 'fa' ? homeSettings?.banner_sub_fa : homeSettings?.banner_sub_en;
  return (
    <div className="banner-preview-wrap">
      <div className="banner-preview-frame">
        <div className="banner-preview-box" style={{ width: widthPct + '%', height: boxHeight }}>
          {current ? <img src={current.url} alt="" /> : <span className="muted">{a.bannerTitle}</span>}
          <div className="banner-preview-text">
            {title ? <strong dir={lang === 'fa' ? 'rtl' : undefined}>{title}</strong> : null}
            {sub ? <span dir={lang === 'fa' ? 'rtl' : undefined}>{sub}</span> : null}
          </div>
        </div>
      </div>
      <p className="muted-small">{widthPct}% × {heightPx}px{images.length > 1 ? ' · ' + (safeIndex + 1) + ' / ' + images.length : ''}</p>
    </div>
  );
}

export default function AdminPage() {
  const { lang, refreshHome } = useShop();
  const a = ADMIN_UI[lang];
  const [checked, setChecked] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [messages, setMessages] = useState([]);
  const [comments, setComments] = useState([]);
  const [homeSettings, setHomeSettings] = useState(null);
  const [stats, setStats] = useState(null);
  const [productModal, setProductModal] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [categoryModal, setCategoryModal] = useState(false);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast({ msg, n: Date.now() });
  }

  useEffect(() => {
    (async () => {
      try {
        await api('/api/admin/me');
        setAuthed(true);
        await loadAll();
      } catch {
        setAuthed(false);
      } finally {
        setChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  async function loadAll() {
    try {
      const [prods, cats, st, msgs, cfg, cms] = await Promise.all([
        api('/api/admin/products'),
        api('/api/admin/categories'),
        api('/api/admin/stats'),
        api('/api/admin/messages'),
        api('/api/admin/settings'),
        api('/api/admin/comments'),
      ]);
      setProducts(prods);
      setCategories(cats);
      setStats(st);
      setMessages(msgs);
      setHomeSettings(cfg);
      setComments(cms);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      setPassword('');
      setAuthed(true);
      await loadAll();
    } catch (err) {
      setLoginError(err.message);
    }
  }

  async function handleLogout() {
    try {
      await api('/api/admin/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setAuthed(false);
    setProducts([]);
    setCategories([]);
    setMessages([]);
    setStats(null);
  }

  function openAddProduct() {
    setProductForm({ ...EMPTY_PRODUCT, category: categories[0]?.id || '' });
    setFormError('');
    setProductModal(true);
  }

  function openEditProduct(p) {
    setProductForm({
      id: p.id,
      nameEn: p.name.en,
      nameFa: p.name.fa,
      descEn: p.desc.en,
      descFa: p.desc.fa,
      category: p.category,
      price: String(p.price),
      oldPrice: p.old_price ? String(p.old_price) : '',
      rating: String(p.rating),
      emoji: p.emoji || '',
      badge: p.badge || '',
      media: p.media || [],
      commentsEnabled: p.comments_enabled !== false,
    });
    setFormError('');
    setProductModal(true);
  }

  function setProductField(key, value) {
    setProductForm((f) => ({ ...f, [key]: value }));
  }

  async function saveProduct(e) {
    e.preventDefault();
    setFormError('');
    const payload = {
      category: productForm.category,
      name: { en: productForm.nameEn, fa: productForm.nameFa },
      desc: { en: productForm.descEn, fa: productForm.descFa },
      price: productForm.price,
      old_price: productForm.oldPrice || null,
      rating: productForm.rating,
      emoji: productForm.emoji,
      badge: productForm.badge || null,
      media: productForm.media,
      comments_enabled: productForm.commentsEnabled,
    };
    try {
      if (productForm.id) {
        await api('/api/admin/products/' + productForm.id, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await api('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setProductModal(false);
      await loadAll();
      showToast(productForm.id ? a.productUpdated : a.productAdded);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function deleteProduct(p) {
    if (!window.confirm(a.confirmProduct(p.name.en))) return;
    try {
      await api('/api/admin/products/' + p.id, { method: 'DELETE' });
      await loadAll();
      showToast(a.productDeleted);
    } catch (err) {
      showToast(err.message);
    }
  }

  function openAddCategory() {
    setCategoryForm(EMPTY_CATEGORY);
    setFormError('');
    setCategoryModal(true);
  }

  function openEditCategory(c) {
    setCategoryForm({
      id: c.id,
      en: c.en,
      fa: c.fa,
      emoji: c.emoji || '',
      media: c.media || [],
      commentsEnabled: c.comments_enabled !== false,
    });
    setFormError('');
    setCategoryModal(true);
  }

  function setCategoryField(key, value) {
    setCategoryForm((f) => ({ ...f, [key]: value }));
  }

  async function saveCategory(e) {
    e.preventDefault();
    setFormError('');
    const payload = {
      en: categoryForm.en,
      fa: categoryForm.fa,
      emoji: categoryForm.emoji,
      media: categoryForm.media,
      comments_enabled: categoryForm.commentsEnabled,
    };
    try {
      if (categoryForm.id) {
        await api('/api/admin/categories/' + categoryForm.id, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await api('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setCategoryModal(false);
      await loadAll();
      showToast(categoryForm.id ? a.categoryUpdated : a.categoryAdded);
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function deleteCategory(c) {
    if (!window.confirm(a.confirmCategory(c.en))) return;
    try {
      await api('/api/admin/categories/' + c.id, { method: 'DELETE' });
      await loadAll();
      showToast(a.categoryDeleted);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function toggleComment(c) {
    try {
      await api('/api/admin/comments/' + c.id, { method: 'PUT', body: JSON.stringify({ enabled: !c.enabled }) });
      await loadAll();
    } catch (err) { showToast(err.message); }
  }

  async function deleteComment(c) {
    if (!window.confirm(a.confirmComment)) return;
    try {
      await api('/api/admin/comments/' + c.id, { method: 'DELETE' });
      await loadAll();
      showToast(a.delete);
    } catch (err) { showToast(err.message); }
  }

  useEffect(() => {
    if (homeSettings) applyAppearance(homeSettings);
  }, [homeSettings]);

  function setFeature(index, patch) {
    setHomeSettings((cur) => ({
      ...cur,
      features: cur.features.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    }));
  }

  function setFeatureText(index, field, langCode, value) {
    setHomeSettings((cur) => ({
      ...cur,
      features: cur.features.map((f, i) =>
        i === index ? { ...f, [field]: { ...f[field], [langCode]: value } } : f
      ),
    }));
  }

  async function saveSettings() {
    try {
      const saved = await api('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(homeSettings),
      });
      setHomeSettings(saved);
      refreshHome();
      showToast(a.settingsSaved);
    } catch (err) {
      showToast(err.message);
    }
  }

  if (!checked) {
    return <div className="admin-loading">{a.loading}</div>;
  }

  if (!authed) {
    return (
      <div className="login-wrap">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="logo">
            Glow<span>Beauty</span>
          </div>
          <h1>{a.adminTitle}</h1>
          <p className="muted">{a.signInSub}</p>
          <LangSwitch />
          <ThemePicker />
          <input
            type="password"
            placeholder={a.adminPassword}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
          />
          {loginError && <p className="error">{loginError}</p>}
          <button className="btn-primary" type="submit">
            {a.signIn}
          </button>
          <Link className="back-link" to="/">
            {a.backToStore}
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <div className="logo">
          Glow<span>Beauty</span>
        </div>
        <div className="admin-lang">
          <LangSwitch />
        </div>
        <ThemePicker />
        <nav>
          <button className={'nav-item' + (tab === 'dashboard' ? ' active' : '')} onClick={() => setTab('dashboard')}>
            📊 {a.dashboard}
          </button>
          <button className={'nav-item' + (tab === 'products' ? ' active' : '')} onClick={() => setTab('products')}>
            🧴 {a.products}
          </button>
          <button className={'nav-item' + (tab === 'categories' ? ' active' : '')} onClick={() => setTab('categories')}>
            🏷️ {a.categories}
          </button>
          <button className={'nav-item' + (tab === 'messages' ? ' active' : '')} onClick={() => setTab('messages')}>
            ✉️ {a.messages}
          </button>
          <button className={'nav-item' + (tab === 'comments' ? ' active' : '')} onClick={() => setTab('comments')}>
            💬 {a.comments}
          </button>
          <button className={'nav-item' + (tab === 'settings' ? ' active' : '')} onClick={() => setTab('settings')}>
            🖼️ {a.homePage}
          </button>
        </nav>
        <Link className="view-store" to="/" target="_blank">
          {a.viewStore}
        </Link>
        <button className="logout" onClick={handleLogout}>
          {a.signOut}
        </button>
      </aside>

      <main className="admin-content">
        {tab === 'dashboard' && (
          <>
            <h1>{a.dashboard}</h1>
            <p className="muted">{a.dashboardSub}</p>
            <div className="stats">
              <div className="stat">
                <span>{stats?.products ?? '—'}</span>
                <label>{a.statProducts}</label>
              </div>
              <div className="stat">
                <span>{stats?.categories ?? '—'}</span>
                <label>{a.statCategories}</label>
              </div>
              <div className="stat">
                <span>{stats?.users ?? '—'}</span>
                <label>{a.statUsers}</label>
              </div>
              <div className="stat">
                <span>{stats?.messages ?? '—'}</span>
                <label>{a.statMessages}</label>
              </div>
              <div className="stat">
                <span>{stats?.comments ?? '—'}</span>
                <label>{a.statComments}</label>
              </div>
              <div className="stat">
                <span>{stats ? fmtPrice(stats.average_price, lang) : '—'}</span>
                <label>{a.statAvg}</label>
              </div>
            </div>
            <div className="dashboard-tip">{a.tip}</div>
          </>
        )}

        {tab === 'products' && (
          <>
            <div className="tab-head">
              <div>
                <h1>{a.products}</h1>
                <p className="muted">
                  {products.length} {a.items}
                </p>
              </div>
              <button className="btn-primary" onClick={openAddProduct}>
                {a.addProduct}
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>{a.name}</th>
                    <th>{a.category}</th>
                    <th>{a.price}</th>
                    <th>{a.media}</th>
                    <th>{a.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="emoji-cell">{p.emoji}</td>
                      <td>
                        {p.name.en}
                        <div className="muted-small" dir="rtl">
                          {p.name.fa}
                        </div>
                      </td>
                      <td>{categories.find((c) => c.id === p.category)?.en || p.category}</td>
                      <td>{fmtPrice(p.price, lang)}</td>
                      <td>{p.media?.length || 0}</td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => openEditProduct(p)}>
                          {a.edit}
                        </button>
                        <button className="icon-btn danger" onClick={() => deleteProduct(p)}>
                          {a.delete}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'categories' && (
          <>
            <div className="tab-head">
              <div>
                <h1>{a.categories}</h1>
                <p className="muted">
                  {categories.length} {a.items}
                </p>
              </div>
              <button className="btn-primary" onClick={openAddCategory}>
                {a.addCategory}
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>{a.id}</th>
                    <th>{a.english}</th>
                    <th>{a.persian}</th>
                    <th>{a.productCount}</th>
                    <th>{a.media}</th>
                    <th>{a.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td className="emoji-cell">{c.emoji}</td>
                      <td>
                        <code>{c.id}</code>
                      </td>
                      <td>{c.en}</td>
                      <td dir="rtl">{c.fa}</td>
                      <td>{c.products}</td>
                      <td>{c.media?.length || 0}</td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => openEditCategory(c)}>
                          {a.edit}
                        </button>
                        <button className="icon-btn danger" onClick={() => deleteCategory(c)}>
                          {a.delete}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'settings' && homeSettings && (
          <>
            <div className="tab-head">
              <div>
                <h1>{a.homePage}</h1>
                <p className="muted">{a.homePageSub}</p>
              </div>
              <button className="btn-primary" onClick={saveSettings}>
                {a.saveSettings}
              </button>
            </div>

            <div className="admin-card">
              <h2>{a.fontTitle}</h2>
              <p className="muted">{a.fontHint}</p>
              <div className="grid2">
                <label>
                  {a.fontLabelEn}
                  <select
                    value={homeSettings.font_en || 'default'}
                    onChange={(e) => setHomeSettings((cur) => ({ ...cur, font_en: e.target.value }))}
                  >
                    {FONT_EN_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {a.fontLabelFa}
                  <select
                    value={homeSettings.font_fa || 'default'}
                    onChange={(e) => setHomeSettings((cur) => ({ ...cur, font_fa: e.target.value }))}
                  >
                    {FONT_FA_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid2">
                <label>
                  {a.fontSize} — {homeSettings.font_scale || 100}%
                  <input
                    type="range"
                    min="80"
                    max="140"
                    step="5"
                    value={homeSettings.font_scale || 100}
                    onChange={(e) =>
                      setHomeSettings((cur) => ({ ...cur, font_scale: Number(e.target.value) }))
                    }
                  />
                </label>
                <div className="font-toggles">
                  <label className="filter-check">
                    <input
                      type="checkbox"
                      checked={Boolean(homeSettings.bold)}
                      onChange={(e) =>
                        setHomeSettings((cur) => ({ ...cur, bold: e.target.checked }))
                      }
                    />
                    <span>{a.boldLabel}</span>
                  </label>
                  <label className="filter-check">
                    <input
                      type="checkbox"
                      checked={Boolean(homeSettings.italic)}
                      onChange={(e) =>
                        setHomeSettings((cur) => ({ ...cur, italic: e.target.checked }))
                      }
                    />
                    <span>{a.italicLabel}</span>
                  </label>
                </div>
              </div>
              <label className="filter-check">
                <input type="checkbox" checked={homeSettings.comments_enabled !== false} onChange={(e) => setHomeSettings((cur) => ({ ...cur, comments_enabled: e.target.checked }))} />
                <span>{a.commentsEnabledSite}</span>
              </label>
              <div className="font-preview" lang="en">
                {a.fontPreview}
              </div>
              <div className="font-preview" lang="fa" dir="rtl">
                {a.fontPreviewFa}
              </div>
            </div>

            <div className="admin-card">
              <h2>{a.heroBg}</h2>
              <p className="muted">{a.heroBgHint}</p>
              <label className="hero-text-field">
                {a.heroTitleEn}
                <input
                  value={homeSettings.hero_title_en || ''}
                  onChange={(e) => setHomeSettings((cur) => ({ ...cur, hero_title_en: e.target.value }))}
                />
              </label>
              <label className="hero-text-field">
                {a.heroTitleFa}
                <input
                  dir="rtl"
                  value={homeSettings.hero_title_fa || ''}
                  onChange={(e) => setHomeSettings((cur) => ({ ...cur, hero_title_fa: e.target.value }))}
                />
              </label>
              <label className="hero-text-field">
                {a.heroSubEn}
                <textarea
                  rows="2"
                  value={homeSettings.hero_sub_en || ''}
                  onChange={(e) => setHomeSettings((cur) => ({ ...cur, hero_sub_en: e.target.value }))}
                />
              </label>
              <label className="hero-text-field">
                {a.heroSubFa}
                <textarea
                  dir="rtl"
                  rows="2"
                  value={homeSettings.hero_sub_fa || ''}
                  onChange={(e) => setHomeSettings((cur) => ({ ...cur, hero_sub_fa: e.target.value }))}
                />
              </label>
              <MultiImagePick
                value={homeSettings.hero_media || []}
                onChange={(list) => setHomeSettings((cur) => ({ ...cur, hero_media: list }))}
                a={a}
                products={products}
                categories={categories}
              />
              <label>
                {a.heroInterval} — {homeSettings.hero_interval || 5}
                <input
                  type="range"
                  min="2"
                  max="30"
                  step="1"
                  value={homeSettings.hero_interval || 5}
                  onChange={(e) =>
                    setHomeSettings((cur) => ({ ...cur, hero_interval: Number(e.target.value) }))
                  }
                />
              </label>
            </div>

            <div className="admin-card">
              <h2>{a.bannerTitle}</h2>
              <p className="muted">{a.bannerHint}</p>
              <label className="hero-text-field">
                {a.heroTitleEn}
                <input value={homeSettings.banner_title_en || ''} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_title_en: e.target.value }))} />
              </label>
              <label className="hero-text-field">
                {a.heroTitleFa}
                <input dir="rtl" value={homeSettings.banner_title_fa || ''} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_title_fa: e.target.value }))} />
              </label>
              <label className="hero-text-field">
                {a.heroSubEn}
                <textarea rows="2" value={homeSettings.banner_sub_en || ''} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_sub_en: e.target.value }))} />
              </label>
              <label className="hero-text-field">
                {a.heroSubFa}
                <textarea dir="rtl" rows="2" value={homeSettings.banner_sub_fa || ''} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_sub_fa: e.target.value }))} />
              </label>
              <MultiImagePick value={homeSettings.banner_media || []} onChange={(list) => setHomeSettings((cur) => ({ ...cur, banner_media: list }))} a={a} products={products} categories={categories} />
              <label>
                {a.bannerInterval} — {homeSettings.banner_interval || 5}
                <input type="range" min="2" max="30" step="1" value={homeSettings.banner_interval || 5} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_interval: Number(e.target.value) }))} />
              </label>
              <label>
                {a.bannerHeight} — {homeSettings.banner_height || 280}px
                <input type="range" min="120" max="900" step="10" value={homeSettings.banner_height || 280} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_height: Number(e.target.value) }))} />
              </label>
              <label>
                {a.bannerWidth} — {homeSettings.banner_width ?? 100}%
                <input type="range" min="40" max="100" step="1" value={homeSettings.banner_width ?? 100} onChange={(e) => setHomeSettings((cur) => ({ ...cur, banner_width: Number(e.target.value) }))} />
              </label>
              <BannerPreview homeSettings={homeSettings} a={a} lang={lang} />
            </div>

            <div className="admin-card">
              <h2>{a.bottomBoxes}</h2>
              <p className="muted">{a.bottomBoxesHint}</p>
              <div className="feature-edit-grid">
                {homeSettings.features.map((f, i) => (
                  <div className="feature-edit" key={i}>
                    <div className="feature-edit-head">
                      <strong>
                        {a.box} {i + 1}
                      </strong>
                      <label className="emoji-field">
                        {a.iconEmoji}
                        <input value={f.emoji} onChange={(e) => setFeature(i, { emoji: e.target.value })} />
                      </label>
                    </div>
                    <ImagePick value={f.image} onChange={(m) => setFeature(i, { image: m })} a={a} />
                    <label>
                      {a.titleEn}
                      <input
                        value={f.title.en}
                        onChange={(e) => setFeatureText(i, 'title', 'en', e.target.value)}
                      />
                    </label>
                    <label>
                      {a.titleFa}
                      <input
                        dir="rtl"
                        value={f.title.fa}
                        onChange={(e) => setFeatureText(i, 'title', 'fa', e.target.value)}
                      />
                    </label>
                    <label>
                      {a.descEn}
                      <textarea
                        rows="2"
                        value={f.desc.en}
                        onChange={(e) => setFeatureText(i, 'desc', 'en', e.target.value)}
                      />
                    </label>
                    <label>
                      {a.descFa}
                      <textarea
                        dir="rtl"
                        rows="2"
                        value={f.desc.fa}
                        onChange={(e) => setFeatureText(i, 'desc', 'fa', e.target.value)}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'messages' && (
          <>
            <h1>{a.messages}</h1>
            <p className="muted">{a.messagesSub}</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{a.name}</th>
                    <th>{a.email}</th>
                    <th>{a.message}</th>
                    <th>{a.date}</th>
                  </tr>
                </thead>
                <tbody>
                  {messages.length === 0 && (
                    <tr>
                      <td colSpan="4" className="muted">
                        {a.noMessages}
                      </td>
                    </tr>
                  )}
                  {messages.map((m) => (
                    <tr key={m.id}>
                      <td>{m.name}</td>
                      <td>{m.email}</td>
                      <td>{m.message}</td>
                      <td className="muted-small">{m.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {tab === 'comments' && (
          <>
            <h1>{a.comments}</h1>
            <p className="muted">{a.commentsSub}</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>{a.name}</th><th>{a.category}</th><th>{a.message}</th><th>{a.commentEnabled}</th><th>{a.actions}</th></tr>
                </thead>
                <tbody>
                  {comments.length === 0 && (<tr><td colSpan="5" className="muted">{a.noComments}</td></tr>)}
                  {comments.map((c) => (
                    <tr key={c.id} className={c.enabled ? '' : 'comment-off'}>
                      <td>{c.author}</td>
                      <td>{lang === 'fa' ? (c.product_name_fa || c.product_name_en) : c.product_name_en}<div className="muted-small">{c.category_name_en || c.category}</div></td>
                      <td>{c.body}{c.rating ? <div className="muted-small">★ {c.rating}</div> : null}</td>
                      <td>{c.enabled ? a.enable : a.disable}</td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => toggleComment(c)}>{c.enabled ? a.disable : a.enable}</button>
                        <button className="icon-btn danger" onClick={() => deleteComment(c)}>{a.delete}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>

      {productModal && (
        <>
          <div className="overlay show" onClick={() => setProductModal(false)} />
          <div className="admin-modal">
            <div className="modal-head">
              <h2>{productForm.id ? a.editProduct : a.addProductTitle}</h2>
              <button className="close-btn" onClick={() => setProductModal(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <form className="modal-form" onSubmit={saveProduct}>
              <div className="grid2">
                <label>
                  {a.nameEn}
                  <input value={productForm.nameEn} onChange={(e) => setProductField('nameEn', e.target.value)} required />
                </label>
                <label>
                  {a.nameFa}
                  <input dir="rtl" value={productForm.nameFa} onChange={(e) => setProductField('nameFa', e.target.value)} required />
                </label>
              </div>
              <div className="grid2">
                <label>
                  {a.descEn}
                  <textarea rows="3" value={productForm.descEn} onChange={(e) => setProductField('descEn', e.target.value)} />
                </label>
                <label>
                  {a.descFa}
                  <textarea dir="rtl" rows="3" value={productForm.descFa} onChange={(e) => setProductField('descFa', e.target.value)} />
                </label>
              </div>
              <div className="grid2">
                <label>
                  {a.category}
                  <select value={productForm.category} onChange={(e) => setProductField('category', e.target.value)} required>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {a.emoji}
                  <input value={productForm.emoji} onChange={(e) => setProductField('emoji', e.target.value)} />
                </label>
              </div>
              <div className="grid3">
                <label>
                  {a.priceToman}
                  <input
                    type="number"
                    step="1000"
                    min="1000"
                    value={productForm.price}
                    onChange={(e) => setProductField('price', e.target.value)}
                    required
                  />
                </label>
                <label>
                  {a.oldPriceToman}
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={productForm.oldPrice}
                    onChange={(e) => setProductField('oldPrice', e.target.value)}
                  />
                </label>
                <label>
                  {a.rating}
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={productForm.rating}
                    onChange={(e) => setProductField('rating', e.target.value)}
                  />
                </label>
              </div>
              <label>
                {a.badge}
                <select value={productForm.badge} onChange={(e) => setProductField('badge', e.target.value)}>
                  <option value="">{a.none}</option>
                  <option value="Bestseller">{a.bestseller}</option>
                  <option value="New">{a.newBadge}</option>
                  <option value="Sale">{a.sale}</option>
                </select>
              </label>
              <label className="filter-check">
                <input type="checkbox" checked={productForm.commentsEnabled !== false} onChange={(e) => setProductField('commentsEnabled', e.target.checked)} />
                <span>{a.commentsEnabledProduct}</span>
              </label>
              <label>
                {a.mediaLabel}
                <MediaEditor media={productForm.media} onChange={(m) => setProductField('media', m)} a={a} />
              </label>
              {formError && <p className="error">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setProductModal(false)}>
                  {a.cancel}
                </button>
                <button type="submit" className="btn-primary">
                  {a.saveProduct}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {categoryModal && (
        <>
          <div className="overlay show" onClick={() => setCategoryModal(false)} />
          <div className="admin-modal">
            <div className="modal-head">
              <h2>{categoryForm.id ? a.editCategory : a.addCategoryTitle}</h2>
              <button className="close-btn" onClick={() => setCategoryModal(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <form className="modal-form" onSubmit={saveCategory}>
              <div className="grid2">
                <label>
                  {a.english}
                  <input value={categoryForm.en} onChange={(e) => setCategoryField('en', e.target.value)} required />
                </label>
                <label>
                  {a.persian}
                  <input dir="rtl" value={categoryForm.fa} onChange={(e) => setCategoryField('fa', e.target.value)} required />
                </label>
              </div>
              <label>
                {a.emoji}
                <input value={categoryForm.emoji} onChange={(e) => setCategoryField('emoji', e.target.value)} />
              </label>
              <label className="filter-check">
                <input type="checkbox" checked={categoryForm.commentsEnabled !== false} onChange={(e) => setCategoryField('commentsEnabled', e.target.checked)} />
                <span>{a.commentsEnabledCategory}</span>
              </label>
              <label>
                {a.mediaLabel}
                <MediaEditor media={categoryForm.media} onChange={(m) => setCategoryField('media', m)} a={a} />
              </label>
              {formError && <p className="error">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setCategoryModal(false)}>
                  {a.cancel}
                </button>
                <button type="submit" className="btn-primary">
                  {a.saveCategory}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      <div className={'toast' + (toast ? ' show' : '')}>{toast?.msg || ''}</div>
    </div>
  );
}
