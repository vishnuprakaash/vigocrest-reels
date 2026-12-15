import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FONT, FPS, W, Z, backOut, clamp, easeInOut, easeOut, isDark, pop, textOn } from "../theme";
import { wordAt, type PlanScene, type Word } from "../Reel";
import { Diorama } from "./Diorama";
import { CharacterScene, Counter, Chart, Headline, MapScene, MoneyFlow, ObjectScene, Split, Timeline } from "./Kinds";

export type SP = { sc: any; t: number; at: (w?: string, fb?: number) => number; dur: number; bg: string };

const KINDS: Record<string, (p: SP) => React.ReactNode> = {
  diorama: Diorama, character: CharacterScene, money: MoneyFlow, counter: Counter, map: MapScene,
  timeline: Timeline, split: Split, object: ObjectScene, chart: Chart, headline: Headline,
};
export const SCENE_KINDS = Object.keys(KINDS);

const Background = ({ bg, t }: { bg: string; t: number }) => {
  const dark = isDark(bg);
  const off = (t * 12) % 60;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: dark
        ? `radial-gradient(110% 75% at 50% 42%, ${C.mid} 0%, ${C.deep} 45%, ${C.forest} 100%)`
        : `radial-gradient(110% 75% at 50% 42%, #FFFFFF 0%, ${C.cream} 50%, ${C.paper} 100%)` }} />
      <AbsoluteFill style={{
        backgroundImage: `radial-gradient(${dark ? "rgba(140,203,46,0.10)" : "rgba(1,77,37,0.07)"} 3px, transparent 3.5px)`,
        backgroundSize: "60px 60px", backgroundPosition: `${off}px ${off * 0.5}px`,
        maskImage: "radial-gradient(85% 65% at 50% 45%, black 20%, transparent 100%)",
      }} />
    </AbsoluteFill>
  );
};

export const Title = ({ text, t0, t, bg, color }: { text: string; t0: number; t: number; bg: string; color?: string }) => {
  if (!text) return null;
  const s = pop(t, t0, 0.45);
  if (s <= 0) return null;
  const len = String(text).length;
  const fs = len > 30 ? 72 : len > 20 ? 84 : 98;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: Z.titleTop, height: Z.titleBottom - Z.titleTop, display: "flex",
      alignItems: "center", justifyContent: "center", textAlign: "center", transform: `scale(${0.8 + 0.2 * s})`, opacity: clamp(s * 1.5) }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fs, lineHeight: `${fs * 1.1}px`, letterSpacing: -1,
        color: color === "red" ? C.red : color === "leaf" ? C.leaf : textOn(bg) }}>{text}</div>
    </div>
  );
};

export const Stamp = ({ text, t0, t, x = 540, y = 900 }: { text: string; t0: number; t: number; x?: number; y?: number }) => {
  if (!text || t < t0) return null;
  const u = clamp((t - t0) / 0.22);
  const s = 2.2 - 1.2 * easeOut(u);
  const w = text.length * 58 + 80;
  return (
    <g transform={`translate(${x} ${y}) rotate(-12) scale(${s})`} opacity={u}>
      <rect x={-w / 2} y={-62} width={w} height={124} rx={14} fill="rgba(192,57,43,0.08)" stroke={C.red} strokeWidth={10} />
      <rect x={-w / 2 + 12} y={-50} width={w - 24} height={100} rx={8} fill="none" stroke={C.red} strokeWidth={4} />
      <text x={0} y={26} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={80} fill={C.red} letterSpacing={4}>{text}</text>
    </g>
  );
};

export const SceneView = ({ ps, dur, index, words, first }: { ps: PlanScene; dur: number; index: number; words: Word[]; first: boolean }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const sc = ps.spec || {};
  const bg = ps.bg || "cream";
  const at = wordAt(words, ps.t0);
  const Kind = KINDS[sc.kind] || ObjectScene;
  // entrance over the previous scene (10 frames)
  const u = easeInOut(f / 10);
  const enter = first ? "none" : ps.enter;
  let style: React.CSSProperties = {};
  if (enter === "slide") style = { transform: `translateX(${(1 - u) * W}px)` };
  else if (enter === "up") style = { transform: `translateY(${(1 - u) * 1920}px)` };
  else if (enter === "zoom") style = { transform: `scale(${1.25 - 0.25 * u})`, opacity: u };
  else if (enter === "wipe") style = { clipPath: `circle(${u * 120}% at 50% 48%)` };
  else if (enter === "fade") style = { opacity: u };
  const push = 1 + 0.035 * clamp(t / Math.max(1, dur));
  return (
    <AbsoluteFill style={style}>
      <Background bg={bg} t={t} />
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 48%" }}>
        {Kind({ sc, t, at, dur, bg })}
      </AbsoluteFill>
      {!first && sc.title && !(sc.reveal && t >= at(sc.reveal.at, 99)) && <Title text={sc.title} t0={at(sc.title_at, 0.15)} t={t} bg={bg} color={sc.title_color} />}
      {sc.stamp && (
        <AbsoluteFill><svg width={1080} height={1920}><Stamp text={String(sc.stamp).toUpperCase()} t0={at(sc.stamp_at, 1.2)} t={t} y={sc.stamp_y || 980} /></svg></AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

export { backOut };
