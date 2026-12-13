// Vigocrest look: colours sampled from the logo (greens on cream), one muted red for losses.
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "@fontsource/poppins/900.css";

export const W = 1080, H = 1920, FPS = 30;

export const C = {
  forest: "#003B14",   // darkest: dramatic backgrounds, outlines, text on cream
  deep: "#014D25",     // main fills
  mid: "#015A25",      // secondary shapes
  leaf: "#63A216",     // highlights, current caption word, rising numbers
  lime: "#8CCB2E",     // brighter leaf for small highlights on dark backgrounds
  cream: "#FDFAF4",    // default background
  paper: "#F3EEDF",    // slightly darker cream for panels
  sand: "#E6DCC3",
  ink: "#12261A",
  red: "#C0392B",      // losses, penalties, mistakes only
  gold: "#E0A526",     // coins
  sky: "#DCEFD9",
  white: "#FFFFFF",
  grey: "#8A958C",
};

export const FONT = "Poppins";
export const named = (n?: string, d: string = C.leaf): string => {
  if (!n) return d;
  const k = String(n).toLowerCase();
  const m: Record<string, string> = {
    forest: C.forest, deep: C.deep, mid: C.mid, green: C.deep, leaf: C.leaf, lime: C.lime, cream: C.cream,
    red: C.red, loss: C.red, gold: C.gold, yellow: C.gold, ink: C.ink, grey: C.grey, gray: C.grey, white: C.white,
    blue: "#2F6FB0", orange: "#D9822B", brown: "#8A5A2B", purple: "#7A4E9A", pink: "#D9738B", maroon: "#7B2D26",
  };
  return m[k] || (k.startsWith("#") ? k : d);
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
export const backOut = (x: number) => { const u = clamp(x), c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
// 0 -> 1 over `d` seconds starting at t0
export const ramp = (t: number, t0: number, d = 0.35) => clamp((t - t0) / d);
export const pop = (t: number, t0: number, d = 0.4) => (t < t0 ? 0 : backOut((t - t0) / d));

// Layout zones (px). Instagram covers the bottom ~20% and the right-hand buttons.
export const Z = {
  titleTop: 250, titleBottom: 520,
  stageTop: 560, stageBottom: 1230,
  capTop: 1290,
};

export const isDark = (bg?: string) => bg === "forest" || bg === "deep" || bg === "night";
export const textOn = (bg?: string) => (isDark(bg) ? C.cream : C.forest);
