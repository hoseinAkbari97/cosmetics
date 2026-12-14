import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';

export default function BlogPage() {
  const { lang, t } = useShop();
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    let cancelled = false;
    api('/api/blog?lang=' + lang)
      .then((p) => {
        if (!cancelled) setPosts(p);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return (
    <div className="page">
      <div className="section-head">
        <h2>{t.blogTitle}</h2>
        <p>{t.blogSub}</p>
      </div>

      <div className="blog-grid">
        {posts.map((post) => (
          <article className="blog-card" key={post.slug}>
            <div className="blog-cover">
              <span>{post.emoji}</span>
            </div>
            <div className="blog-body">
              <span className="blog-date">{fmtDate(post.date, lang)}</span>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
              <Link className="read-more" to={'/blog/' + post.slug}>
                {t.readMore}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
