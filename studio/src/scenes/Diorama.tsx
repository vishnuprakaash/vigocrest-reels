import React from "react";
import { C, FONT, clamp, easeOut, named, pop } from "../theme";
import { Thing } from "../Things";
import { NameTag, Person, resolveChar } from "../Character";
import type { SP } from "./index";

// A little animated set inside a diorama box: shop, kitchen, stall, office, clinic, home, factory, street, market.
// Characters stand on the floor; props pop in on spoken words.
const BX = 60, BY = 590, BW = 960, BH = 620, FLOOR = 1090;

const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const Shelves = ({ t }: { t: number }) => (
  <g>
    {[0, 1, 2].map((r) => (
      <g key={r}>
        <rect x={130} y={720 + r * 105} width={820} height={14} fill="#A27A4C" stroke={C.forest} strokeWidth={4} />
        {Array.from({ length: 13 }).map((_, i) => {
          const h = 50 + rnd(r * 20 + i) * 35, w = 44 + rnd(i * 3 + r) * 12;
          const cols = [C.leaf, C.red, C.gold, "#2F6FB0", C.mid, "#D9822B"];
          return <rect key={i} x={140 + i * 62} y={720 + r * 105 - h} width={w} height={h} rx={6} fill={cols[(i + r * 2) % cols.length]} stroke={C.forest} strokeWidth={3} />;
        })}
      </g>
    ))}
  </g>
);

const Counter = ({ y = 1010, color = "#A27A4C" }: { y?: number; color?: string }) => (
  <g>
    <rect x={150} y={y} width={780} height={BY + BH - y - 10} fill={color} stroke={C.forest} strokeWidth={5} />
    <rect x={130} y={y - 22} width={820} height={26} rx={6} fill="#8A6239" stroke={C.forest} strokeWidth={5} />
  </g>
);

const Steam = ({ x, y, t }: { x: number; y: number; t: number }) => (
  <g opacity={0.7}>
    {[0, 1, 2].map((k) => {
      const p = ((t * 0.6 + k / 3) % 1);
      return <circle key={k} cx={x + Math.sin(p * 6 + k) * 14} cy={y - p * 120} r={14 + p * 18} fill="#FFFFFF" opacity={(1 - p) * 0.8} />;
    })}
  </g>
);

const Skyline = ({ y, dark }: { y: number; dark?: boolean }) => (
  <g fill={dark ? "#1E4A2E" : "#BFD8BE"}>
    {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={BX + i * 98} y={y - 60 - rnd(i) * 140} width={86} height={200 + rnd(i) * 140} />)}
  </g>
);

const SETS: Record<string, (t: number, night: boolean) => React.ReactNode> = {
  shop: (t) => (<g><Shelves t={t} />
    <path d={`M${BX} ${BY} L${BX + BW} ${BY} L${BX + BW} ${BY + 70} L${BX} ${BY + 70} Z`} fill={C.leaf} />
    {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${BX + i * 80} ${BY} l40 0 l0 70 l-40 0 Z`} fill={i % 2 ? C.cream : C.leaf} />)}
    {Array.from({ length: 12 }).map((_, i) => <path key={`s${i}`} d={`M${BX + i * 80} ${BY + 70} q20 26 40 0 q20 26 40 0`} fill={i % 2 ? C.leaf : C.cream} stroke={C.forest} strokeWidth={3} />)}
    <Counter /></g>),
  kitchen: (t) => (<g>
    {Array.from({ length: 9 }).map((_, r) => Array.from({ length: 12 }).map((_, c) => <rect key={`${r}${c}`} x={BX + c * 80} y={BY + r * 60} width={80} height={60} fill={(r + c) % 2 ? "#F4F7F2" : "#E5EEE3"} />))}
    <rect x={720} y={650} width={220} height={170} rx={10} fill={C.sky} stroke={C.forest} strokeWidth={5} />
    <path d="M830 650 L830 820 M720 735 L940 735" stroke={C.forest} strokeWidth={5} />
    <Counter y={980} color="#8E9AA0" />
    <rect x={230} y={940} width={300} height={40} rx={8} fill="#3C4A57" stroke={C.forest} strokeWidth={4} />
    <path d="M260 940 L280 870 L400 870 L420 940 Z" fill="#9AA3A8" stroke={C.forest} strokeWidth={5} />
    <path d="M420 940 L430 890 L510 890 L520 940 Z" fill="#7B2D26" stroke={C.forest} strokeWidth={5} />
    <Steam x={340} y={860} t={t} /><Steam x={470} y={880} t={t + 0.4} />
  </g>),
  stall: (t) => (<g>
    <Skyline y={900} />
    <rect x={BX} y={1000} width={BW} height={BH} fill="#C9C2B0" />
    <path d="M260 760 Q540 640 820 760 Z" fill={C.red} stroke={C.forest} strokeWidth={6} />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${260 + i * 112} 760 q56 30 112 0`} fill={i % 2 ? C.cream : C.red} stroke={C.forest} strokeWidth={4} />)}
    <path d="M540 700 L540 960" stroke={C.forest} strokeWidth={10} />
    <rect x={280} y={940} width={520} height={110} rx={10} fill="#C9A06B" stroke={C.forest} strokeWidth={6} />
    <rect x={330} y={870} width={200} height={70} rx={6} fill="rgba(220,239,217,0.7)" stroke={C.forest} strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={360 + i * 36} cy={915} r={14} fill={C.gold} stroke={C.forest} strokeWidth={3} />)}
    <circle cx={340} cy={1080} r={34} fill={C.forest} /><circle cx={740} cy={1080} r={34} fill={C.forest} />
    <Steam x={680} y={900} t={t} />
  </g>),
  office: (t, night) => (<g>
    <rect x={140} y={640} width={800} height={330} rx={12} fill={night ? "#0F2A1A" : "#CFE6F2"} stroke={C.forest} strokeWidth={6} />
    <Skyline y={960} dark={night} />
    <rect x={140} y={640} width={800} height={330} rx={12} fill="none" stroke={C.forest} strokeWidth={6} />
    <path d="M540 640 L540 970" stroke={C.forest} strokeWidth={6} />
    <Counter y={1010} color="#6F5A44" />
    <Thing type="laptop" x={700} y={950} size={190} />
    <path d="M200 1000 Q190 930 230 900 Q240 950 260 1000 Z" fill={C.leaf} stroke={C.forest} strokeWidth={4} />
  </g>),
  clinic: () => (<g>
    <rect x={BX} y={BY} width={BW} height={BH} fill="#EEF5F7" />
    <rect x={180} y={660} width={120} height={120} rx={14} fill={C.white} stroke={C.forest} strokeWidth={5} />
    <path d="M240 680 L240 760 M200 720 L280 720" stroke={C.red} strokeWidth={22} />
    <rect x={680} y={650} width={220} height={260} rx={8} fill={C.white} stroke={C.forest} strokeWidth={5} />
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={710} y={690 + i * 40} width={160 - i * 18} height={14} rx={7} fill={C.sand} />)}
    <Counter y={1020} color="#DDE6E8" />
  </g>),
  home: (t) => (<g>
    <rect x={BX} y={BY} width={BW} height={BH} fill="#F6EBD9" />
    <rect x={620} y={650} width={280} height={230} rx={8} fill={C.sky} stroke={C.forest} strokeWidth={6} />
    <path d={`M620 650 Q${680 + Math.sin(t) * 6} 760 640 880 L620 880 Z M900 650 Q${840 + Math.sin(t) * 6} 760 880 880 L900 880 Z`} fill={C.red} stroke={C.forest} strokeWidth={4} />
    <rect x={150} y={700} width={150} height={110} rx={6} fill="#F2D9A6" stroke={C.forest} strokeWidth={5} />
    <Counter y={1000} color="#B88A5A" />
    <Thing type="tiffin" x={300} y={930} size={140} /><Thing type="tiffin" x={420} y={930} size={140} />
    <Steam x={420} y={860} t={t} />
  </g>),
  factory: (t) => (<g>
    <rect x={BX} y={BY} width={BW} height={BH} fill="#DCE3DF" />
    {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M${BX + i * 160} ${BY + 120} L${BX + i * 160 + 80} ${BY + 30} L${BX + i * 160 + 160} ${BY + 120} Z`} fill="#BFD8BE" stroke={C.forest} strokeWidth={4} />)}
    <rect x={BX} y={980} width={BW} height={40} fill="#3C4A57" stroke={C.forest} strokeWidth={4} />
    {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={BX + 40 + i * 80} cy={1000} r={14} fill="#9AA3A8" />)}
    {Array.from({ length: 5 }).map((_, i) => {
      const x = BX + ((t * 120 + i * 220) % (BW + 100)) - 60;
      return <Thing key={i} type="box" x={x} y={930} size={110} />;
    })}
    <rect x={760} y={760} width={180} height={200} rx={10} fill={C.mid} stroke={C.forest} strokeWidth={5} />
    <circle cx={850} cy={830} r={40} fill="#9AA3A8" stroke={C.forest} strokeWidth={5} transform={`rotate(${t * 90} 850 830)`} />
  </g>),
  street: (t) => (<g>
    <rect x={BX} y={BY} width={BW} height={BH} fill="#DCEFD9" />
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={110 + i * 300} y={700} width={260} height={330} fill={[C.paper, "#F2D9A6", "#E5EEE3"][i]} stroke={C.forest} strokeWidth={5} />
        <path d={`M${100 + i * 300} 700 l280 0 l-20 60 l-240 0 Z`} fill={[C.leaf, C.red, "#2F6FB0"][i]} stroke={C.forest} strokeWidth={4} />
        <rect x={150 + i * 300} y={800} width={180} height={230} fill="#9AA3A8" stroke={C.forest} strokeWidth={4} />
      </g>
    ))}
    <rect x={BX} y={1030} width={BW} height={180} fill="#5B6670" />
    {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={BX + i * 180 + ((t * 60) % 180)} y={1110} width={90} height={12} fill={C.cream} />)}
    <Thing type="scooter" x={BX + ((t * 260) % (BW + 300)) - 150} y={1080} size={170} />
  </g>),
  market: (t) => (<g>
    <rect x={BX} y={BY} width={BW} height={BH} fill="#F6EBD9" />
    {[0, 1, 2].map((i) => <Thing key={i} type="stall" x={230 + i * 310} y={880} size={300} />)}
    <rect x={BX} y={1040} width={BW} height={170} fill="#C9C2B0" />
  </g>),
};

export const Diorama = ({ sc, t, at }: SP) => {
  const setting = SETS[sc.setting] ? sc.setting : "shop";
  const night = sc.time === "night";
  const open = easeOut(t / 0.5);
  const chars: any[] = sc.characters || (sc.character ? [sc.character] : []);
  const props: any[] = sc.props || [];
  const crowd = Math.min(6, sc.crowd || 0);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs><clipPath id="box"><rect x={BX} y={BY} width={BW} height={BH} rx={36} /></clipPath></defs>
      <g transform={`translate(540 ${BY + BH / 2}) scale(${0.92 + 0.08 * open}) translate(-540 ${-(BY + BH / 2)})`} opacity={open}>
        <rect x={BX + 10} y={BY + 18} width={BW} height={BH} rx={36} fill="rgba(0,40,15,0.18)" />
        <g clipPath="url(#box)">
          <rect x={BX} y={BY} width={BW} height={BH} fill={night ? "#173C26" : C.sky} />
          <rect x={BX} y={FLOOR + 40} width={BW} height={BH} fill={night ? "#2B3A2F" : "#E2D4B4"} />
          {SETS[setting](t, night)}
          {Array.from({ length: crowd }).map((_, i) => {
            const dir = i % 2 ? 1 : -1, sp = 90 + rnd(i) * 60;
            const x = dir > 0 ? BX - 120 + ((t * sp + i * 260) % (BW + 240)) : BX + BW + 120 - ((t * sp + i * 260) % (BW + 240));
            return <Person key={`c${i}`} c={{ look: ["man", "woman", "elder_man", "young_woman"][i % 4], outfit: ["blue", "orange", "purple", "pink"][i % 4], skin: ["light", "medium", "dark"][i % 3] }}
              x={x} y={1200} scale={0.42} t={t + i} walk={1} flip={dir < 0} />;
          })}
          {chars.map((cc, i) => {
            const c = resolveChar(cc.who || cc);
            const t0 = at(cc.at, 0.1 + i * 0.2);
            const s = pop(t, t0, 0.45);
            if (s <= 0) return null;
            const x = BX + BW * ((cc.x ?? (chars.length === 1 ? 50 : 30 + i * 40)) / 100);
            const expr = (cc.change || []).reduce((e: string, ch: any) => (t >= at(ch.at, 99) ? ch.expression : e), cc.expression || "happy");
            const behind = setting === "shop" || setting === "office" || setting === "clinic" || setting === "kitchen" || setting === "home";
            return <Person key={i} c={c} x={x} y={(behind ? 1180 : 1200) + (1 - s) * 60} scale={(cc.scale || 0.62) * (0.9 + 0.1 * s)} t={t} expression={expr} gesture={cc.gesture || "none"} flip={cc.flip} />;
          })}
          {props.map((p, i) => {
            const t0 = at(p.at, 0.4 + i * 0.3);
            const s = pop(t, t0, 0.4);
            if (s <= 0) return null;
            const x = BX + BW * ((p.x ?? 25 + i * 25) / 100);
            const y = p.y ? BY + BH * (p.y / 100) : 940;
            return <Thing key={i} type={p.type} x={x} y={y - (1 - s) * 40} size={(p.size || 170) * s} label={p.label} sub={p.sub} color={p.color} />;
          })}
        </g>
        <rect x={BX} y={BY} width={BW} height={BH} rx={36} fill="none" stroke={C.forest} strokeWidth={10} />
        {sc.sign && (
          <g>
            <rect x={540 - Math.min(420, String(sc.sign).length * 30 + 80) / 2} y={BY - 48} width={Math.min(420, String(sc.sign).length * 30 + 80)} height={88} rx={18} fill={C.forest} stroke={C.leaf} strokeWidth={5} />
            <text x={540} y={BY + 10} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={Math.min(48, 700 / Math.max(4, String(sc.sign).length))} fill={C.cream}>{String(sc.sign).toUpperCase()}</text>
          </g>
        )}
        {chars.filter((c) => c.name_tag !== false && (c.name || (c.who && (c.who.name || typeof c.who === "string")))).slice(0, 1).map((cc, i) => {
          const c = resolveChar(cc.who || cc);
          const t0 = at(cc.name_at || cc.at, 0.5);
          const o = clamp((t - t0 - 0.3) / 0.3);
          if (o <= 0 || !c.name || sc.sign) return null;
          return <g key={i} opacity={o}><NameTag x={BX + BW * ((cc.x ?? 50) / 100)} y={BY - 10} text={c.name} /></g>;
        })}
      </g>
    </svg>
  );
};
