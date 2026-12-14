import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate, stars } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';

export default function Comments({ product }) {
  const { lang, t, user, showToast } = useShop();
  const [state, setState] = useState(null);
  const [body, setBody] = useState('');
  const [rating, setRating] = useState(0);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function load() {
    try {
      const data = await api('/api/products/' + product.id + '/comments');
      setState(data);
    } catch {
      setState({ enabled: false, comments: [] });
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  if (!state) return null;

  const enabled = state.enabled && product.comments_enabled !== false;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await api('/api/products/' + product.id + '/comments', {
        method: 'POST',
        body: JSON.stringify({ body: body.trim(), rating: rating || null }),
      });
      setState((s) => ({ ...s, comments: [res.comment, ...s.comments] }));
      setBody('');
      setRating(0);
      showToast(t.commentPosted);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="comments-section">
      <div className="section-head">
        <h2>{t.commentsTitle}</h2>
      </div>
      {!enabled ? (
        <p className="muted comments-off">{t.commentsDisabled}</p>
      ) : (
        <>
          {state.comments.length === 0 ? (
            <p className="muted">{t.noComments}</p>
          ) : (
            <div className="comments-list">
              {state.comments.map((c) => (
                <article className="comment-item" key={c.id}>
                  <div className="comment-head">
                    <strong>{c.author || '—'}</strong>
                    {c.rating ? <span className="stars">{stars(c.rating)}</span> : null}
                    <span className="muted-small">{c.created_at ? fmtDate(c.created_at.slice(0, 10), lang) : ''}</span>
                  </div>
                  <p>{c.body}</p>
                </article>
              ))}
            </div>
          )}
          {user ? (
            <form className="comment-form" onSubmit={submit}>
              <label>
                {t.commentRating}
                <span className="rating-pick">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={'rating-star' + (rating >= n ? ' active' : '')}
                      onClick={() => setRating(n === rating ? 0 : n)}
                      aria-label={String(n)}
                    >
                      ★
                    </button>
                  ))}
                </span>
              </label>
              <label>
                <textarea
                  rows="3"
                  placeholder={t.commentPh}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  required
                />
              </label>
              {error && <p className="error">{error}</p>}
              <button className="btn btn-primary" type="submit" disabled={sending || body.trim().length < 3}>
                {t.commentPost}
              </button>
            </form>
          ) : (
            <p className="muted">
              {t.commentSignIn}{' '}
              <Link className="read-more" to="/login">
                {t.signIn}
              </Link>
            </p>
          )}
        </>
      )}
    </section>
  );
}
