import { useState } from 'react';
import { api } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';

export default function ContactPage() {
  const { t, showToast } = useShop();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/contact', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', email: '', message: '' });
      showToast(t.sent);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page contact-page">
      <div className="section-head">
        <h2>{t.contactTitle}</h2>
        <p>{t.contactSub}</p>
      </div>

      <div className="contact-layout">
        <form className="contact-form" onSubmit={submit}>
          <label>
            {t.nameLabel}
            <input
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              required
            />
          </label>
          <label>
            {t.emailLabel}
            <input
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              required
            />
          </label>
          <label>
            {t.messageLabel}
            <textarea
              rows="5"
              value={form.message}
              onChange={(e) => setField('message', e.target.value)}
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? t.sending : t.sendBtn}
          </button>
        </form>

        <aside className="contact-info">
          <h3>{t.contactInfoTitle}</h3>
          <p>
            <span>✉️</span> {t.contactEmail}
          </p>
          <p>
            <span>📞</span> {t.contactPhone}
          </p>
          <p>
            <span>📍</span> {t.contactAddress}
          </p>
        </aside>
      </div>
    </div>
  );
}
