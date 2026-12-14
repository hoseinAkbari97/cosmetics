import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtPrice } from '../api.js';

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
  emoji: '🧴',
  badge: '',
  media: [],
};

const EMPTY_CATEGORY = { id: null, en: '', fa: '', emoji: '✨', media: [] };

function MediaEditor({ media, onChange }) {
  const [url, setUrl] = useState('');
  const [type, setType] = useState('image');

  function add() {
    if (!url.trim()) return;
    onChange([...media, { type, url: url.trim() }]);
    setUrl('');
  }

  return (
    <div className="media-editor">
      <span className="media-hint">
        Add images or videos by URL. Example: https://example.com/photo.jpg or clip.mp4
      </span>
      <div className="media-add-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="image">Image</option>
          <option value="video">Video</option>
        </select>
        <button className="btn-primary" type="button" onClick={add}>
          Add
        </button>
      </div>
      {media.length > 0 && (
        <div className="media-list">
          {media.map((m, i) => (
            <div className="media-item" key={i}>
              <span className="media-type">{m.type}</span>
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

export default function AdminPage() {
  const [checked, setChecked] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('dashboard');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [messages, setMessages] = useState([]);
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
      const [prods, cats, st, msgs] = await Promise.all([
        api('/api/admin/products'),
        api('/api/admin/categories'),
        api('/api/admin/stats'),
        api('/api/admin/messages'),
      ]);
      setProducts(prods);
      setCategories(cats);
      setStats(st);
      setMessages(msgs);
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
      emoji: p.emoji,
      badge: p.badge || '',
      media: p.media || [],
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
      showToast(productForm.id ? 'Product updated' : 'Product added');
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function deleteProduct(p) {
    if (!window.confirm(`Delete "${p.name.en}"?`)) return;
    try {
      await api('/api/admin/products/' + p.id, { method: 'DELETE' });
      await loadAll();
      showToast('Product deleted');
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
      emoji: c.emoji || '✨',
      media: c.media || [],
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
      showToast(categoryForm.id ? 'Category updated' : 'Category added');
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function deleteCategory(c) {
    if (!window.confirm(`Delete category "${c.en}"?`)) return;
    try {
      await api('/api/admin/categories/' + c.id, { method: 'DELETE' });
      await loadAll();
      showToast('Category deleted');
    } catch (err) {
      showToast(err.message);
    }
  }

  if (!checked) {
    return <div className="admin-loading">Loading…</div>;
  }

  if (!authed) {
    return (
      <div className="login-wrap">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="logo">
            Glow<span>Beauty</span>
          </div>
          <h1>Admin panel</h1>
          <p className="muted">Sign in to manage products, categories, and messages.</p>
          <input
            type="password"
            placeholder="Admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
          />
          {loginError && <p className="error">{loginError}</p>}
          <button className="btn-primary" type="submit">
            Sign in
          </button>
          <Link className="back-link" to="/">
            ← Back to store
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
        <nav>
          <button className={'nav-item' + (tab === 'dashboard' ? ' active' : '')} onClick={() => setTab('dashboard')}>
            📊 Dashboard
          </button>
          <button className={'nav-item' + (tab === 'products' ? ' active' : '')} onClick={() => setTab('products')}>
            🧴 Products
          </button>
          <button className={'nav-item' + (tab === 'categories' ? ' active' : '')} onClick={() => setTab('categories')}>
            🏷️ Categories
          </button>
          <button className={'nav-item' + (tab === 'messages' ? ' active' : '')} onClick={() => setTab('messages')}>
            ✉️ Messages
          </button>
        </nav>
        <Link className="view-store" to="/" target="_blank">
          ← View store
        </Link>
        <button className="logout" onClick={handleLogout}>
          Sign out
        </button>
      </aside>

      <main className="admin-content">
        {tab === 'dashboard' && (
          <>
            <h1>Dashboard</h1>
            <p className="muted">A quick look at your store.</p>
            <div className="stats">
              <div className="stat">
                <span>{stats?.products ?? '—'}</span>
                <label>Products</label>
              </div>
              <div className="stat">
                <span>{stats?.categories ?? '—'}</span>
                <label>Categories</label>
              </div>
              <div className="stat">
                <span>{stats?.users ?? '—'}</span>
                <label>Users</label>
              </div>
              <div className="stat">
                <span>{stats?.messages ?? '—'}</span>
                <label>Messages</label>
              </div>
              <div className="stat">
                <span>{stats ? fmtPrice(stats.average_price, 'en') : '—'}</span>
                <label>Average price</label>
              </div>
            </div>
            <div className="dashboard-tip">
              Tip: every change you save here appears on the storefront right away. Products and
              categories can hold several images and videos.
            </div>
          </>
        )}

        {tab === 'products' && (
          <>
            <div className="tab-head">
              <div>
                <h1>Products</h1>
                <p className="muted">{products.length} items</p>
              </div>
              <button className="btn-primary" onClick={openAddProduct}>
                + Add product
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Media</th>
                    <th>Actions</th>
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
                      <td>{fmtPrice(p.price, 'en')}</td>
                      <td>{p.media?.length || 0}</td>
                      <td className="actions">
                        <button className="icon-btn" onClick={() => openEditProduct(p)}>
                          Edit
                        </button>
                        <button className="icon-btn danger" onClick={() => deleteProduct(p)}>
                          Delete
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
                <h1>Categories</h1>
                <p className="muted">{categories.length} items</p>
              </div>
              <button className="btn-primary" onClick={openAddCategory}>
                + Add category
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    <th>ID</th>
                    <th>English</th>
                    <th>Persian</th>
                    <th>Products</th>
                    <th>Media</th>
                    <th>Actions</th>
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
                          Edit
                        </button>
                        <button className="icon-btn danger" onClick={() => deleteCategory(c)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'messages' && (
          <>
            <h1>Messages</h1>
            <p className="muted">Messages sent from the contact page.</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Message</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {messages.length === 0 && (
                    <tr>
                      <td colSpan="4" className="muted">
                        No messages yet.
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
      </main>

      {productModal && (
        <>
          <div className="overlay show" onClick={() => setProductModal(false)} />
          <div className="admin-modal">
            <div className="modal-head">
              <h2>{productForm.id ? 'Edit product' : 'Add product'}</h2>
              <button className="close-btn" onClick={() => setProductModal(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <form className="modal-form" onSubmit={saveProduct}>
              <div className="grid2">
                <label>
                  Name (EN)
                  <input value={productForm.nameEn} onChange={(e) => setProductField('nameEn', e.target.value)} required />
                </label>
                <label>
                  Name (FA)
                  <input dir="rtl" value={productForm.nameFa} onChange={(e) => setProductField('nameFa', e.target.value)} required />
                </label>
              </div>
              <div className="grid2">
                <label>
                  Description (EN)
                  <textarea rows="3" value={productForm.descEn} onChange={(e) => setProductField('descEn', e.target.value)} />
                </label>
                <label>
                  Description (FA)
                  <textarea dir="rtl" rows="3" value={productForm.descFa} onChange={(e) => setProductField('descFa', e.target.value)} />
                </label>
              </div>
              <div className="grid2">
                <label>
                  Category
                  <select value={productForm.category} onChange={(e) => setProductField('category', e.target.value)} required>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Emoji
                  <input value={productForm.emoji} onChange={(e) => setProductField('emoji', e.target.value)} />
                </label>
              </div>
              <div className="grid3">
                <label>
                  Price (Toman)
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
                  Old price (Toman)
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={productForm.oldPrice}
                    onChange={(e) => setProductField('oldPrice', e.target.value)}
                  />
                </label>
                <label>
                  Rating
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
                Badge
                <select value={productForm.badge} onChange={(e) => setProductField('badge', e.target.value)}>
                  <option value="">None</option>
                  <option value="Bestseller">Bestseller</option>
                  <option value="New">New</option>
                  <option value="Sale">Sale</option>
                </select>
              </label>
              <label>
                Images and videos
                <MediaEditor media={productForm.media} onChange={(m) => setProductField('media', m)} />
              </label>
              {formError && <p className="error">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setProductModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save product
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
              <h2>{categoryForm.id ? 'Edit category' : 'Add category'}</h2>
              <button className="close-btn" onClick={() => setCategoryModal(false)} aria-label="Close">
                ✕
              </button>
            </div>
            <form className="modal-form" onSubmit={saveCategory}>
              <div className="grid2">
                <label>
                  English name
                  <input value={categoryForm.en} onChange={(e) => setCategoryField('en', e.target.value)} required />
                </label>
                <label>
                  نام فارسی
                  <input dir="rtl" value={categoryForm.fa} onChange={(e) => setCategoryField('fa', e.target.value)} required />
                </label>
              </div>
              <label>
                Emoji
                <input value={categoryForm.emoji} onChange={(e) => setCategoryField('emoji', e.target.value)} />
              </label>
              <label>
                Images and videos
                <MediaEditor media={categoryForm.media} onChange={(m) => setCategoryField('media', m)} />
              </label>
              {formError && <p className="error">{formError}</p>}
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={() => setCategoryModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save category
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
