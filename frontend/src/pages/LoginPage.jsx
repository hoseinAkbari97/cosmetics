import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';

export default function LoginPage() {
  const { t, user, login } = useShop();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/');
  }, [user, navigate]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(phone, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <div className="logo">
          Glow<span>Beauty</span>
        </div>
        <h1>{t.loginTitle}</h1>
        <p className="muted">{t.loginSub}</p>
        <label>
          {t.phoneLabel}
          <input
            type="tel"
            inputMode="tel"
            dir="ltr"
            placeholder={t.phonePh}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            autoFocus
          />
        </label>
        <label>
          {t.passwordLabel}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>
          {t.loginBtn}
        </button>
        <Link className="back-link" to="/register">
          {t.needAccount}
        </Link>
      </form>
    </div>
  );
}
