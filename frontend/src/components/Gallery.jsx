import { useEffect, useState } from 'react';

export default function Gallery({ media = [], emoji, category, className = '' }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    setActive(0);
  }, [media]);

  if (!media.length) {
    return (
      <div className={'gallery-empty media-' + category + ' ' + className}>
        <span className="gallery-emoji">{emoji}</span>
      </div>
    );
  }

  const index = Math.min(active, media.length - 1);
  const current = media[index];

  return (
    <div className={'gallery ' + className}>
      <div className={'gallery-main media-' + category}>
        {current.type === 'video' ? (
          <video src={current.url} controls playsInline />
        ) : (
          <img src={current.url} alt="" />
        )}
      </div>
      {media.length > 1 && (
        <div className="gallery-thumbs">
          {media.map((m, i) => (
            <button
              key={i}
              type="button"
              className={'thumb' + (i === index ? ' active' : '')}
              onClick={() => setActive(i)}
            >
              {m.type === 'video' ? <span className="thumb-play">▶</span> : <img src={m.url} alt="" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
