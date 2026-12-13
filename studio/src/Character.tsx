import React from "react";
import { C, FONT, named } from "./theme";

// Flat 2D people drawn in code. Local box 400 x 800, feet at y = 780, head centre (200, 150).
// look: man | woman | elder_man | elder_woman | young_man | young_woman
// expression: happy | worried | shocked | thinking | confident | sad | angry | neutral
// gesture: none | point | wave | chin | cheer | shrug

export type CharSpec = {
  name?: string; look?: string; skin?: string; outfit?: string; mustache?: boolean; glasses?: boolean;
  beard?: boolean; cap?: boolean; apron?: boolean; coat?: boolean;
};

export const PRESETS: Record<string, CharSpec> = {
  ramesh: { name: "Ramesh", look: "man", skin: "medium", outfit: "leaf", mustache: true },
  priya: { name: "Priya", look: "woman", skin: "medium", outfit: "maroon" },
};

const SKIN: Record<string, string> = { light: "#EBC29A", medium: "#C98B5E", dark: "#8D5A3B", wheat: "#D9A273" };
const S = { stroke: C.forest, strokeWidth: 6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export const resolveChar = (c: any): CharSpec => {
  if (!c) return PRESETS.ramesh;
  if (typeof c === "string") return PRESETS[c.toLowerCase()] || { name: c, look: "man" };
  const p = c.name && PRESETS[String(c.name).toLowerCase()];
  return { ...(p || {}), ...c };
};

const Arm = ({ side, gesture, skin, sleeve, t }: { side: 1 | -1; gesture: string; skin: string; sleeve: string; t: number }) => {
  // shoulder at (200 + side*95, 300)
  const sx = 200 + side * 92, sy = 300;
  let ex = sx + side * 30, ey = sy + 130, hx = sx + side * 20, hy = sy + 250;
  const wav = Math.sin(t * 9) * 18;
  if (side === 1 && gesture === "point") { ex = sx + 110; ey = sy + 40; hx = sx + 210; hy = sy + 10; }
  if (side === 1 && gesture === "wave") { ex = sx + 80; ey = sy - 40; hx = sx + 90 + wav; hy = sy - 170; }
  if (side === 1 && gesture === "chin") { ex = sx + 20; ey = sy + 120; hx = 230; hy = 235; }
  if (gesture === "cheer") { ex = sx + side * 60; ey = sy - 90; hx = sx + side * 80; hy = sy - 200 + Math.sin(t * 8 + side) * 10; }
  if (gesture === "shrug") { ex = sx + side * 85; ey = sy + 70; hx = sx + side * 150; hy = sy + 10; }
  return (
    <g>
      <path d={`M${sx} ${sy} Q${ex} ${ey - 10} ${ex} ${ey} L${hx} ${hy}`} fill="none" stroke={C.forest} strokeWidth={62} strokeLinecap="round" />
      <path d={`M${sx} ${sy} Q${ex} ${ey - 10} ${ex} ${ey} L${hx} ${hy}`} fill="none" stroke={sleeve} strokeWidth={50} strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={28} fill={skin} {...S} />
      {side === 1 && gesture === "point" && <path d={`M${hx + 20} ${hy - 4} L${hx + 62} ${hy - 10}`} stroke={C.forest} strokeWidth={22} strokeLinecap="round" />}
      {side === 1 && gesture === "point" && <path d={`M${hx + 20} ${hy - 4} L${hx + 60} ${hy - 10}`} stroke={skin} strokeWidth={12} strokeLinecap="round" />}
    </g>
  );
};

export const Person = ({ c, expression = "neutral", gesture = "none", t = 0, x = 0, y = 0, scale = 1, flip = false, walk = 0, talk = false }:
  { c: CharSpec; expression?: string; gesture?: string; t?: number; x?: number; y?: number; scale?: number; flip?: boolean; walk?: number; talk?: boolean }) => {
  const look = c.look || "man";
  const fem = look.includes("woman");
  const elder = look.startsWith("elder");
  const young = look.startsWith("young");
  const skin = SKIN[c.skin || "medium"] || c.skin || SKIN.medium;
  const cloth = named(c.outfit, fem ? "#7B2D26" : C.leaf);
  const hair = elder ? "#B9B9B4" : "#1E1A18";
  const bob = Math.sin(t * 2.2) * 4 + (walk ? Math.abs(Math.sin(t * 8)) * -8 : 0);
  const blink = (t % 3.4) > 3.25;
  const e = expression;
  const eyeR = e === "shocked" ? 13 : 10;
  const browY = e === "shocked" ? -20 : e === "happy" ? -8 : 0;
  const browTilt = e === "worried" || e === "sad" ? -10 : e === "angry" ? 12 : 0;
  const mouth = (() => {
    if (talk && Math.sin(t * 22) > 0.2) return <ellipse cx={200} cy={200} rx={18} ry={12} fill="#5A1F1A" {...S} strokeWidth={4} />;
    switch (e) {
      case "happy": return <path d="M168 192 Q200 228 232 192 Z" fill="#5A1F1A" {...S} strokeWidth={5} />;
      case "confident": return <path d="M176 200 Q206 214 230 192" fill="none" {...S} />;
      case "shocked": return <ellipse cx={200} cy={205} rx={17} ry={22} fill="#5A1F1A" {...S} strokeWidth={5} />;
      case "worried": return <path d="M176 210 Q188 198 200 208 Q212 218 224 206" fill="none" {...S} />;
      case "sad": case "angry": return <path d="M174 214 Q200 192 226 214" fill="none" {...S} />;
      case "thinking": return <path d="M184 206 L222 200" fill="none" {...S} />;
      default: return <path d="M176 200 Q200 214 224 200" fill="none" {...S} />;
    }
  })();
  const legPhase = walk ? Math.sin(t * 8) * 22 : 0;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -scale : scale} ${scale}) translate(-200 -780)`}>
      {/* legs */}
      <path d={`M170 560 L${165 + legPhase} 770`} stroke={C.forest} strokeWidth={56} strokeLinecap="round" />
      <path d={`M230 560 L${235 - legPhase} 770`} stroke={C.forest} strokeWidth={56} strokeLinecap="round" />
      <path d={`M170 560 L${165 + legPhase} 760`} stroke={fem ? cloth : "#3B4A5A"} strokeWidth={44} strokeLinecap="round" />
      <path d={`M230 560 L${235 - legPhase} 760`} stroke={fem ? cloth : "#3B4A5A"} strokeWidth={44} strokeLinecap="round" />
      {/* back hair for women */}
      {fem && !elder && <path d="M118 150 Q110 330 150 360 L250 360 Q290 330 282 150 Z" fill={hair} {...S} />}
      {/* torso */}
      <path d={fem ? "M108 300 Q120 255 200 250 Q280 255 292 300 L310 600 Q200 625 90 600 Z" : "M108 300 Q120 255 200 250 Q280 255 292 300 L300 580 Q200 600 100 580 Z"}
        fill={c.coat ? C.white : cloth} {...S} />
      {fem && <path d="M120 290 Q200 420 300 560" fill="none" stroke={C.gold} strokeWidth={26} opacity={0.9} />}
      {!fem && !c.coat && <path d="M200 262 L200 380" stroke={C.forest} strokeWidth={4} opacity={0.5} />}
      {!fem && !c.coat && [300, 335].map((yy) => <circle key={yy} cx={200} cy={yy} r={5} fill={C.forest} opacity={0.6} />)}
      {c.apron && <path d="M140 330 L260 330 L270 580 L130 580 Z" fill={C.white} {...S} />}
      {c.coat && <path d="M200 262 L170 420 M200 262 L230 420" stroke={C.forest} strokeWidth={5} />}
      {/* neck + head */}
      <rect x={176} y={215} width={48} height={50} fill={skin} {...S} />
      <ellipse cx={120} cy={160} rx={14} ry={20} fill={skin} {...S} />
      <ellipse cx={280} cy={160} rx={14} ry={20} fill={skin} {...S} />
      <ellipse cx={200} cy={150} rx={80} ry={88} fill={skin} {...S} />
      {/* hair */}
      {!fem && !elder && <path d="M118 140 Q115 58 200 55 Q285 58 282 140 Q262 92 200 96 Q150 96 118 140 Z" fill={hair} {...S} />}
      {!fem && elder && <><path d="M120 150 Q118 110 140 100 L140 140 Z M280 150 Q282 110 260 100 L260 140 Z" fill={hair} {...S} /></>}
      {fem && <path d="M118 150 Q112 58 200 56 Q288 58 282 150 Q270 100 200 98 Q130 100 118 150 Z" fill={hair} {...S} />}
      {fem && elder && <circle cx={200} cy={62} r={30} fill={hair} {...S} />}
      {fem && <circle cx={200} cy={112} r={6} fill={C.red} />}
      {c.cap && <path d="M120 112 Q125 50 200 48 Q275 50 280 112 Z M270 105 L330 112" fill={C.deep} {...S} />}
      {/* brows, eyes */}
      <g transform={`translate(0 ${browY})`}>
        <path d={`M150 ${118 + browTilt} L184 ${118 - browTilt * 0.4}`} stroke={hair === "#B9B9B4" ? "#777" : hair} strokeWidth={9} strokeLinecap="round" />
        <path d={`M216 ${118 - browTilt * 0.4} L250 ${118 + browTilt}`} stroke={hair === "#B9B9B4" ? "#777" : hair} strokeWidth={9} strokeLinecap="round" />
      </g>
      {blink ? <><path d="M156 148 L182 148 M218 148 L244 148" stroke={C.forest} strokeWidth={6} strokeLinecap="round" /></> :
        <><circle cx={169} cy={148} r={eyeR} fill={C.forest} /><circle cx={231} cy={148} r={eyeR} fill={C.forest} />
          <circle cx={172} cy={144} r={3.5} fill={C.white} /><circle cx={234} cy={144} r={3.5} fill={C.white} /></>}
      {c.glasses && <g fill="none" stroke={C.forest} strokeWidth={5}><circle cx={169} cy={148} r={24} /><circle cx={231} cy={148} r={24} /><path d="M193 148 L207 148" /></g>}
      <path d="M200 160 Q194 178 204 180" fill="none" stroke={C.forest} strokeWidth={4} opacity={0.6} />
      {(c.mustache || elder && !fem) && <path d="M168 186 Q184 172 200 182 Q216 172 232 186 Q216 192 200 188 Q184 192 168 186 Z" fill={hair === "#B9B9B4" ? "#DDD" : hair} />}
      {c.beard && <path d="M128 175 Q140 255 200 258 Q260 255 272 175 Q250 225 200 228 Q150 225 128 175 Z" fill={hair} />}
      {mouth}
      {(e === "worried" || e === "shocked") && <path d="M290 95 q8 14 0 22 q-8 -8 0 -22 Z" fill="#7FC4E8" opacity={0.9} />}
      {/* arms on top */}
      <Arm side={-1} gesture={gesture} skin={skin} sleeve={c.coat ? C.white : cloth} t={t} />
      <Arm side={1} gesture={gesture} skin={skin} sleeve={c.coat ? C.white : cloth} t={t} />
      {young && null}
    </g>
  );
};

export const NameTag = ({ x, y, text }: { x: number; y: number; text: string }) => {
  const w = text.length * 26 + 50;
  return (
    <g>
      <rect x={x - w / 2} y={y - 34} width={w} height={60} rx={30} fill={C.leaf} stroke={C.forest} strokeWidth={4} />
      <text x={x} y={y + 6} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={C.white}>{text}</text>
    </g>
  );
};
