import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';

export default function BlogPostPage() {
  const { slug } = useParams();
  const { lang, t } = useShop();
  const [post, setPost] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPost(null);
    setError(false);
    api('/api/blog/' + slug + '?lang=' + lang)
      .then((p) => {
        if (!cancelled) setPost(p);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, lang]);

  if (error) {
    return (
      <div className="page">
        <p className="muted">{t.notFound}</p>
        <Link className="back-link-inline" to="/blog">
          {t.backToBlog}
        </Link>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="page">
        <p className="muted">…</p>
      </div>
    );
  }

  return (
    <div className="page post-page">
      <Link className="back-link-inline" to="/blog">
        {t.backToBlog}
      </Link>
      <div className="post-cover">
        <span>{post.emoji}</span>
      </div>
      <article className="post">
        <span className="blog-date">{fmtDate(post.date, lang)}</span>
        <h1>{post.title}</h1>
        {post.body.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </article>
    </div>
  );
}
