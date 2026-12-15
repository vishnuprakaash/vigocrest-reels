import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, FONT, FPS, Z, clamp, easeOut, isDark, textOn } from "./theme";
import { Captions } from "./Captions";
import { EndCard } from "./EndCard";
import { SceneView } from "./scenes";
import { Cover } from "./Cover";

export type Word = { w: string; start: number; end: number };
export type Chunk = { words: Word[]; start: number; hold: number };
export type PlanScene = { t0: number; t1: number; i: number; spec: any; words: Word[]; bg: string; enter: string };
export type Plan = {
  T: number; lang: string; watermark: string;
  hook: { text: string; t0: number; t1: number; words: Word[] };
  scenes: PlanScene[]; chunks: Chunk[]; end_t0: number; cover_t0?: number; cover?: any;
};
export type ReelProps = { plan: Plan | null };

const norm = (w: string) => String(w).toLowerCase().normalize("NFKD").replace(/[^a-z0-9ऀ-ॿ₹%]/g, "");

// Big hook text in the title zone, each word lighting up as it is spoken (replaces captions for line 0).
const Hook = ({ plan, t }: { plan: Plan; t: number }) => {
  const h = plan.hook;
  if (!h || t < h.t0 || t > h.t1 + 0.6) return null;
  const sc = plan.scenes[0];
  const dark = isDark(sc?.bg);
  const out = clamp((h.t1 + 0.6 - t) / 0.3);
  const words = h.words.length ? h.words : h.text.split(/\s+/).map((w, i) => ({ w, start: h.t0 + i * 0.3, end: h.t0 + i * 0.3 + 0.3 }));
  const len = h.text.length;
  const fs = len > 40 ? 74 : len > 34 ? 84 : len > 24 ? 96 : 110;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: Z.titleTop - 10, display: "flex", flexWrap: "wrap", justifyContent: "center",
      columnGap: 24, rowGap: 0, opacity: out }}>
      {words.map((w, i) => {
        const e = easeOut((t - w.start + 0.12) / 0.22);
        const on = t >= w.start - 0.05;
        return (
          <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: fs, lineHeight: `${fs * 1.12}px`, letterSpacing: -1,
            color: (i === words.length - 1 || /₹|\d/.test(w.w)) ? C.leaf : textOn(sc?.bg), opacity: on ? 1 : 0.14,
            transform: `translateY(${(1 - e) * 30}px) scale(${0.9 + 0.1 * e})`, display: "inline-block",
            textShadow: dark ? "0 6px 24px rgba(0,0,0,0.35)" : "0 4px 0 rgba(0,59,20,0.08)" }}>{w.w}</span>
        );
      })}
    </div>
  );
};

const Watermark = ({ text, bg }: { text: string; bg: string }) => (
  <div style={{ position: "absolute", left: 56, top: 120, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 0.5,
    color: isDark(bg) ? C.cream : C.forest, opacity: 0.6, textShadow: isDark(bg) ? "0 2px 8px rgba(0,0,0,0.5)" : "0 1px 4px rgba(253,250,244,0.9)" }}>
    {text}
  </div>
);

export const Reel = ({ plan }: ReelProps) => {
  const frame = useCurrentFrame();
  if (!plan) return null;
  const t = frame / FPS;
  const cur = plan.scenes.find((s) => t >= s.t0 && t < s.t1) || plan.scenes[plan.scenes.length - 1];
  const inEnd = t >= plan.end_t0;
  return (
    <AbsoluteFill style={{ backgroundColor: C.cream }}>
      {plan.scenes.map((s, k) => {
        const from = Math.round(s.t0 * FPS);
        const dur = Math.max(1, Math.round((s.t1 - s.t0) * FPS) + 10); // 10 frames overlap for the transition
        return (
          <Sequence key={k} from={from} durationInFrames={dur} layout="none">
            <SceneView ps={s} dur={dur / FPS} index={k} words={s.words} first={k === 0} />
          </Sequence>
        );
      })}
      <Sequence from={Math.round(plan.end_t0 * FPS)} layout="none">
        <EndCard />
      </Sequence>
      {plan.cover_t0 && t >= plan.cover_t0 && <Cover cover={plan.cover} />}
      {!inEnd && <Hook plan={plan} t={t} />}
      {!inEnd && <Captions chunks={plan.chunks} t={t} hookEnd={plan.hook ? plan.hook.t1 : -1} bg={cur?.bg} />}
      {!inEnd && <Watermark text={plan.watermark || "@vigocrest"} bg={cur?.bg || "cream"} />}
    </AbsoluteFill>
  );
};

export const wordAt = (words: Word[], t0: number) => (w?: string, fallback = 0.3) => {
  if (!w) return fallback;
  const parts = String(w).split(/\s+/).map(norm).filter(Boolean);
  if (!parts.length) return fallback;
  const target = parts[0];
  const hit = words.find((x) => norm(x.w) === target) || words.find((x) => norm(x.w).startsWith(target) && target.length >= 3);
  return hit ? Math.max(0, hit.start - t0) : fallback;
};

export { Img, staticFile };
