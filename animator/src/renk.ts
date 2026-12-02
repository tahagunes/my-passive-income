export const CIZGI = '#2a2320'; // tüm dış hatlar
export const CIZGI_K = 7; // dış hat kalınlığı

const clamp = (v: number, a = 0, b = 255) => Math.max(a, Math.min(b, v));

// amt > 0 açar, < 0 koyulaştırır (-1..1)
export const ton = (hex: string, amt: number): string => {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (amt >= 0) {
    r = r + (255 - r) * amt;
    g = g + (255 - g) * amt;
    b = b + (255 - b) * amt;
  } else {
    r = r * (1 + amt);
    g = g * (1 + amt);
    b = b * (1 + amt);
  }
  const s = (v: number) => Math.round(clamp(v)).toString(16).padStart(2, '0');
  return `#${s(r)}${s(g)}${s(b)}`;
};

// deterministik sözde rastgele
export const rastgele = (tohum: number) => {
  const x = Math.sin(tohum * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const metinTohum = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return h;
};
