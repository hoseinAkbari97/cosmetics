const FA_FALLBACK = "'Vazirmatn', 'Segoe UI', Tahoma, sans-serif";

export const FONT_EN_OPTIONS = [
  {
    id: 'default',
    label: 'Blush (default)',
    body: "'Inter', system-ui, -apple-system, sans-serif",
    head: "'Playfair Display', serif",
  },
  {
    id: 'inter',
    label: 'Inter',
    body: "'Inter', system-ui, -apple-system, sans-serif",
    head: "'Inter', sans-serif",
  },
  {
    id: 'poppins',
    label: 'Poppins',
    body: "'Poppins', system-ui, sans-serif",
    head: "'Poppins', sans-serif",
  },
  {
    id: 'nunito',
    label: 'Nunito',
    body: "'Nunito', system-ui, sans-serif",
    head: "'Nunito', sans-serif",
  },
  {
    id: 'lora',
    label: 'Lora',
    body: "'Lora', serif",
    head: "'Lora', serif",
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    body: "'Playfair Display', serif",
    head: "'Playfair Display', serif",
  },
];

export const FONT_FA_OPTIONS = [
  {
    id: 'default',
    label: 'Vazirmatn (default)',
    body: "'Vazirmatn', 'Segoe UI', Tahoma, sans-serif",
    head: "'Vazirmatn', serif",
  },
  {
    id: 'vazirmatn',
    label: 'Vazirmatn',
    body: "'Vazirmatn', " + FA_FALLBACK,
    head: "'Vazirmatn', serif",
  },
  {
    id: 'noto-naskh',
    label: 'Noto Naskh Arabic',
    body: "'Noto Naskh Arabic', " + FA_FALLBACK,
    head: "'Noto Naskh Arabic', 'Vazirmatn', serif",
  },
  {
    id: 'noto-kufi',
    label: 'Noto Kufi Arabic',
    body: "'Noto Kufi Arabic', " + FA_FALLBACK,
    head: "'Noto Kufi Arabic', 'Vazirmatn', sans-serif",
  },
  {
    id: 'markazi',
    label: 'Markazi Text',
    body: "'Markazi Text', " + FA_FALLBACK,
    head: "'Markazi Text', 'Vazirmatn', serif",
  },
  {
    id: 'lalezar',
    label: 'Lalezar',
    body: "'Lalezar', 'Vazirmatn', sans-serif",
    head: "'Lalezar', 'Vazirmatn', sans-serif",
  },
  {
    id: 'gulzar',
    label: 'Gulzar',
    body: "'Gulzar', " + FA_FALLBACK,
    head: "'Gulzar', 'Vazirmatn', serif",
  },
];

function pick(options, id) {
  return options.find((f) => f.id === id) || options[0];
}

export function applyAppearance(settings) {
  const cfg = settings || {};
  const en = pick(FONT_EN_OPTIONS, cfg.font_en);
  const fa = pick(FONT_FA_OPTIONS, cfg.font_fa);
  const scale = Math.max(80, Math.min(140, Number(cfg.font_scale) || 100));
  const root = document.documentElement;
  root.style.setProperty('--font-en', en.body);
  root.style.setProperty('--font-en-head', en.head);
  root.style.setProperty('--font-fa', fa.body);
  root.style.setProperty('--font-fa-head', fa.head);
  root.style.setProperty('--text-scale', String(scale / 100));
  root.style.setProperty('--body-weight', cfg.bold ? '600' : '400');
  root.style.setProperty('--body-style', cfg.italic ? 'italic' : 'normal');
}
