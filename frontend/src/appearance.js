const FALLBACK = "'Vazirmatn', system-ui, -apple-system, sans-serif";

export const FONT_OPTIONS = [
  {
    id: 'default',
    label: 'Blush (default)',
    body: "'Inter', " + FALLBACK,
    head: "'Playfair Display', 'Vazirmatn', serif",
  },
  {
    id: 'inter',
    label: 'Inter',
    body: "'Inter', " + FALLBACK,
    head: "'Inter', 'Vazirmatn', sans-serif",
  },
  {
    id: 'poppins',
    label: 'Poppins',
    body: "'Poppins', " + FALLBACK,
    head: "'Poppins', 'Vazirmatn', sans-serif",
  },
  {
    id: 'nunito',
    label: 'Nunito',
    body: "'Nunito', " + FALLBACK,
    head: "'Nunito', 'Vazirmatn', sans-serif",
  },
  {
    id: 'lora',
    label: 'Lora',
    body: "'Lora', 'Vazirmatn', serif",
    head: "'Lora', 'Vazirmatn', serif",
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    body: "'Playfair Display', 'Vazirmatn', serif",
    head: "'Playfair Display', 'Vazirmatn', serif",
  },
  {
    id: 'vazirmatn',
    label: 'Vazirmatn',
    body: "'Vazirmatn', system-ui, sans-serif",
    head: "'Vazirmatn', serif",
  },
];

export function applyAppearance(settings) {
  const font = FONT_OPTIONS.find((f) => f.id === (settings && settings.font)) || FONT_OPTIONS[0];
  const scale = Number(settings && settings.font_scale) || 100;
  const root = document.documentElement;
  root.style.setProperty('--font-body', font.body);
  root.style.setProperty('--font-head', font.head);
  root.style.fontSize = Math.max(80, Math.min(140, scale)) + '%';
}
