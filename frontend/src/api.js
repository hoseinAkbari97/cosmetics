export async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && data.detail) || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function uploadMedia(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && data.detail) || 'Upload failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export function fmtPrice(value, lang) {
  const nf = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US');
  return lang === 'fa' ? `${nf.format(value)} تومان` : `${nf.format(value)} Toman`;
}

export function stars(rating) {
  const full = Math.max(0, Math.min(5, Math.round(rating)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

export function loadLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function fmtDate(iso, lang) {
  try {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}
