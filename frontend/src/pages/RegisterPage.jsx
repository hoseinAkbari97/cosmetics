import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';

export default function RegisterPage() {
  const { t, user, register } = useShop();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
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
      await register({
        phone,
        password,
        email,
        first_name: firstName,
        last_name: lastName,
        username,
      });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const optional = '(' + t.optionalLabel + ')';

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <div className="logo">
          Glow<span>Beauty</span>
        </div>
        <h1>{t.registerTitle}</h1>
        <p className="muted">{t.registerSub}</p>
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
            minLength={6}
          />
        </label>
        <label>
          {t.emailLabel} {optional}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          {t.firstNameLabel} {optional}
          <input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </label>
        <label>
          {t.lastNameLabel} {optional}
          <input value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </label>
        <label>
          {t.usernameLabel} {optional}
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>
          {t.registerBtn}
        </button>
        <Link className="back-link" to="/login">
          {t.haveAccount}
        </Link>
      </form>
    </div>
  );
}
