import { useEffect, useState } from 'react';

export default function Gallery({ media = [], emoji, category, className = '' }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState({});

  useEffect(() => {
    setActive(0);
    setFailed({});
  }, [media]);

  const usable = media.filter((m) => m.type === 'video' || !failed[m.url]);

  if (!usable.length) {
    return (
      <div className={'gallery-empty media-' + category + ' ' + className}>
        {emoji ? <span className="gallery-emoji">{emoji}</span> : null}
      </div>
    );
  }

  const index = Math.min(active, usable.length - 1);
  const current = usable[index];

  function fail(url) {
    setFailed((f) => ({ ...f, [url]: true }));
  }

  return (
    <div className={'gallery ' + className}>
      <div className={'gallery-main media-' + category}>
        {current.type === 'video' ? (
          <video src={current.url} controls playsInline onError={() => fail(current.url)} />
        ) : (
          <img src={current.url} alt="" onError={() => fail(current.url)} />
        )}
      </div>
      {usable.length > 1 && (
        <div className="gallery-thumbs">
          {usable.map((m, i) => (
            <button
              key={m.url + i}
              type="button"
              className={'thumb' + (i === index ? ' active' : '')}
              onClick={() => setActive(i)}
            >
              {m.type === 'video' ? (
                <span className="thumb-play">▶</span>
              ) : (
                <img src={m.url} alt="" onError={() => fail(m.url)} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
