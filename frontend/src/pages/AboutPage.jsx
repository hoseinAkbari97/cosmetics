import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';

export default function AboutPage() {
  const { t } = useShop();

  return (
    <div>
      <section className="hero about-hero">
        <div className="hero-inner">
          <h1>{t.aboutTitle}</h1>
          <p>{t.aboutSub}</p>
          <div className="hero-cta">
            <Link className="btn btn-primary" to="/shop">
              {t.aboutHeroCta}
            </Link>
          </div>
        </div>
      </section>

      <section className="page about-story">
        <div className="about-text">
          <h2>{t.aboutTitle}</h2>
          <p>{t.aboutP1}</p>
          <p>{t.aboutP2}</p>
        </div>
        <div className="about-art" aria-hidden="true">
          <div className="about-art-card">💇‍♀️</div>
          <div className="about-art-card">🧴</div>
          <div className="about-art-card">💄</div>
          <div className="about-art-card">🌸</div>
        </div>
      </section>

      <section className="about-stats">
        <div className="stat-card">
          <strong>12k+</strong>
          <span>{t.aboutStat1}</span>
        </div>
        <div className="stat-card">
          <strong>16</strong>
          <span>{t.aboutStat2}</span>
        </div>
        <div className="stat-card">
          <strong>5</strong>
          <span>{t.aboutStat3}</span>
        </div>
      </section>

      <section className="page">
        <div className="section-head">
          <h2>{t.aboutValuesTitle}</h2>
        </div>
        <div className="features">
          <div className="feature-card">
            <div className="feature-icon">🚚</div>
            <h3>{t.f1t}</h3>
            <p>{t.f1d}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">↩️</div>
            <h3>{t.f2t}</h3>
            <p>{t.f2d}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🛡️</div>
            <h3>{t.f3t}</h3>
            <p>{t.f3d}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
