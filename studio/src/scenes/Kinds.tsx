import React from "react";
import { C, FONT, Z, backOut, clamp, easeInOut, easeOut, isDark, named, pop, textOn } from "../theme";
import { Thing } from "../Things";
import { NameTag, Person, resolveChar } from "../Character";
import { INDIA_H, INDIA_PATH, INDIA_W, project } from "../india";
import type { SP } from "./index";

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>{children}</svg>
);

// Indian digit grouping: 250000 -> 2,50,000
export const inr = (n: number, dec = 0) => {
  const neg = n < 0; n = Math.abs(n);
  const [i, d] = n.toFixed(dec).split(".");
  const last3 = i.slice(-3), rest = i.slice(0, -3);
  const s = (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," : "") + last3;
  return (neg ? "-" : "") + s + (d ? "." + d : "");
};

const Card = ({ x, y, w, h, bg, children, glow }: any) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 36, background: isDark(bg) ? "rgba(253,250,244,0.08)" : C.white,
    border: `6px solid ${glow || (isDark(bg) ? "rgba(253,250,244,0.35)" : C.forest)}`, boxShadow: glow ? `0 0 40px ${glow}` : "0 14px 30px rgba(0,40,15,0.12)" }}>{children}</div>
);

const Label = ({ x, y, w, text, size = 44, color, bg, align = "center", weight = 800 }: any) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: FONT, fontWeight: weight, fontSize: size,
    lineHeight: `${size * 1.15}px`, color: color || textOn(bg) }}>{text}</div>
);

// ---------------------------------------------------------------- character close-up
export const CharacterScene = ({ sc, t, at, bg }: SP) => {
  const c = resolveChar(sc.who || sc.character);
  const expr = (sc.change || []).reduce((e: string, ch: any) => (ch.expression && t >= at(ch.at, 99) ? ch.expression : e), sc.expression || "happy");
  const gest = (sc.change || []).reduce((g: string, ch: any) => (ch.gesture && t >= at(ch.at, 99) ? ch.gesture : g), sc.gesture || "none");
  const s = pop(t, 0, 0.5);
  const bubbleT = at(sc.bubble_at, 0.6);
  const b = pop(t, bubbleT, 0.4);
  const props: any[] = sc.props || [];
  const dark = isDark(bg);
  return (
    <>
      <Svg>
        <circle cx={540} cy={880} r={360 * easeOut(t / 0.5)} fill={dark ? "rgba(140,203,46,0.14)" : "rgba(99,162,22,0.14)"} />
        <circle cx={540} cy={880} r={300 * easeOut(t / 0.6)} fill="none" stroke={dark ? "rgba(140,203,46,0.35)" : "rgba(1,77,37,0.18)"} strokeWidth={6} strokeDasharray="18 16" />
        <Person c={c} x={540} y={1775 + (1 - s) * 120} scale={1.45} t={t} expression={expr} gesture={gest} />
        <rect x={110} y={1190} width={860} height={800} rx={20} fill="#A27A4C" stroke={C.forest} strokeWidth={7} />
        {[0, 1, 2].map((k) => <line key={k} x1={150} y1={1300 + k * 90} x2={930} y2={1300 + k * 90} stroke="#8A6239" strokeWidth={6} />)}
        <rect x={90} y={1170} width={900} height={34} rx={10} fill="#8A6239" stroke={C.forest} strokeWidth={7} />
        {props.map((p, i) => {
          const ps = pop(t, at(p.at, 0.5 + i * 0.3), 0.4);
          if (ps <= 0) return null;
          const x = p.x ? 1080 * p.x / 100 : i % 2 ? 840 : 240;
          return <Thing key={i} type={p.type} x={x} y={1090 - (1 - ps) * 40} size={(p.size || 190) * ps} label={p.label} sub={p.sub} color={p.color} />;
        })}
        {sc.name_tag !== false && c.name && <g opacity={clamp((t - 0.4) / 0.3)}><NameTag x={540} y={1172} text={c.name} /></g>}
      </Svg>
      {sc.bubble && b > 0 && (
        <div style={{ position: "absolute", left: 120, right: 120, top: Z.stageTop - 60, display: "flex", justifyContent: "center", transform: `scale(${b})`, transformOrigin: "50% 100%" }}>
          <div style={{ position: "relative", background: C.white, border: `6px solid ${C.forest}`, borderRadius: 40, padding: "22px 40px", fontFamily: FONT, fontWeight: 800,
            fontSize: 52, lineHeight: "62px", color: C.forest, textAlign: "center", maxWidth: 760 }}>
            {sc.bubble}
            <div style={{ position: "absolute", left: "50%", bottom: -34, width: 40, height: 40, background: C.white, borderRight: `6px solid ${C.forest}`, borderBottom: `6px solid ${C.forest}`, transform: "translateX(-50%) rotate(45deg)" }} />
          </div>
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------- money flowing between boxes
export const MoneyFlow = ({ sc, t, at, bg }: SP) => {
  const boxes: any[] = (sc.boxes || []).slice(0, 3);
  const n = Math.max(1, boxes.length);
  const xs = n === 1 ? [540] : n === 2 ? [290, 790] : [190, 540, 890];
  const cw = n === 3 ? 310 : 430, y0 = 660, ch = 400;
  const flows: any[] = sc.flows || [];
  const idx = (k: any) => typeof k === "number" ? k : Math.max(0, boxes.findIndex((b) => b.id === k || b.label === k));
  const arrived = (i: number) => flows.some((fl) => idx(fl.to) === i && t > at(fl.at, 0.8) + 1.1 && t < at(fl.at, 0.8) + 1.5);
  return (
    <>
      {boxes.map((b, i) => {
        const s = pop(t, at(b.at, 0.1 + i * 0.25), 0.4);
        if (s <= 0) return null;
        const pulse = arrived(i) ? 1.06 : 1;
        return (
          <div key={i} style={{ position: "absolute", left: xs[i] - cw / 2, top: y0, width: cw, height: ch, transform: `scale(${s * pulse})` }}>
            <Card x={0} y={0} w={cw} h={ch} bg={bg} glow={b.tone === "loss" ? C.red : b.tone === "gain" ? C.leaf : undefined}>
              <svg width={cw - 12} height={280} style={{ position: "absolute", top: 10, left: 0 }}><Thing type={b.icon || "shop"} x={(cw - 12) / 2} y={140} size={250} label={b.icon_label} /></svg>
              <Label x={10} y={295} w={cw - 32} text={b.label} size={n === 3 ? 38 : 44} bg={bg} />
            </Card>
          </div>
        );
      })}
      {boxes.map((b, i) => {
        if (!b.value) return null;
        const v = pop(t, at(b.value_at, 1.0 + i * 0.3), 0.4);
        if (v <= 0) return null;
        return <Label key={`v${i}`} x={xs[i] - 220} y={y0 + ch + 30} w={440} text={b.value} size={64} weight={900}
          color={b.tone === "loss" ? C.red : b.tone === "gain" ? C.leaf : textOn(bg)} />;
      })}
      <Svg>
        {flows.map((fl, k) => {
          const a = idx(fl.from), b2 = idx(fl.to);
          const t0 = at(fl.at, 0.8 + k * 0.8);
          const count = Math.min(8, fl.count || 5);
          const x1 = xs[a] ?? 540, x2 = xs[b2] ?? 540, yA = y0 + 120;
          return (
            <g key={k}>
              {Array.from({ length: count }).map((_, j) => {
                const u = clamp((t - t0 - j * 0.12) / 0.9);
                if (u <= 0 || u >= 1) return null;
                const e = easeInOut(u);
                const x = x1 + (x2 - x1) * e, y = yA - Math.sin(e * Math.PI) * 260;
                return <Thing key={j} type={fl.item || "coin"} x={x} y={y} size={90} rot={e * 360} label={fl.item === "note" ? "₹" : undefined} />;
              })}
              {fl.label && t > t0 && (
                <g opacity={clamp((t - t0) / 0.3)}>
                  <rect x={(x1 + x2) / 2 - 150} y={yA - 380} width={300} height={74} rx={37} fill={fl.tone === "loss" ? C.red : C.leaf} />
                  <text x={(x1 + x2) / 2} y={yA - 330} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={40} fill={C.white}>{fl.label}</text>
                </g>
              )}
            </g>
          );
        })}
      </Svg>
    </>
  );
};

// ---------------------------------------------------------------- big number ticking
export const Counter = ({ sc, t, at, bg }: SP) => {
  const from = Number(sc.from ?? 0), to = Number(sc.to ?? 100);
  const t0 = at(sc.at, 0.3), d = sc.duration || 1.6;
  const u = easeOut((t - t0) / d);
  const v = from + (to - from) * u;
  const down = to < from || sc.tone === "loss";
  const col = sc.tone === "neutral" ? textOn(bg) : down ? C.red : C.leaf;
  const shake = sc.crash && u > 0.95 && t - t0 - d < 0.4 ? Math.sin(t * 80) * 10 : 0;
  const txt = `${sc.prefix || ""}${inr(v, sc.decimals || 0)}${sc.suffix || ""}`;
  const fs = txt.length > 11 ? 150 : txt.length > 8 ? 180 : 220;
  const s = pop(t, 0, 0.45);
  return (
    <>
      <Svg>
        <g opacity={0.9}>
          {Array.from({ length: 9 }).map((_, i) => {
            const h = (down ? 9 - i : i + 1) * 46 * clamp((t - t0 - i * 0.06) / 0.5);
            return <rect key={i} x={135 + i * 90} y={1180 - h} width={60} height={h} rx={10} fill={down ? "rgba(192,57,43,0.16)" : isDark(bg) ? "rgba(140,203,46,0.18)" : "rgba(99,162,22,0.18)"} />;
          })}
        </g>
        {sc.icon && <Thing type={sc.icon} x={540} y={700} size={200 * s} label={sc.icon_label} />}
      </Svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: sc.icon ? 800 : 720, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: fs,
        letterSpacing: -4, color: col, transform: `translateX(${shake}px) scale(${0.85 + 0.15 * s})`, opacity: s }}>{txt}</div>
      {sc.label && <Label x={80} y={(sc.icon ? 800 : 720) + fs * 1.15} w={920} text={sc.label} size={54} bg={bg} />}
    </>
  );
};

// ---------------------------------------------------------------- India map with pins and routes
const CITIES: [string, number, number][] = [
  ["Delhi", 77.21, 28.61], ["Mumbai", 72.88, 19.08], ["Kolkata", 88.36, 22.57], ["Chennai", 80.27, 13.08], ["Bengaluru", 77.59, 12.97],
  ["Hyderabad", 78.49, 17.39], ["Ahmedabad", 72.57, 23.02], ["Pune", 73.86, 18.52], ["Jaipur", 75.79, 26.91], ["Lucknow", 80.95, 26.85],
  ["Patna", 85.14, 25.59], ["Bhopal", 77.41, 23.26], ["Indore", 75.86, 22.72], ["Nagpur", 79.09, 21.15], ["Surat", 72.83, 21.17],
  ["Kochi", 76.27, 9.93], ["Guwahati", 91.74, 26.14], ["Bhubaneswar", 85.82, 20.30], ["Chandigarh", 76.78, 30.73], ["Raipur", 81.63, 21.25],
  ["Ranchi", 85.31, 23.34], ["Coimbatore", 76.96, 11.02], ["Vizag", 83.22, 17.69], ["Varanasi", 82.97, 25.32], ["Amritsar", 74.87, 31.63],
  ["Srinagar", 74.80, 34.08], ["Dehradun", 78.03, 30.32], ["Madurai", 78.12, 9.93], ["Mangaluru", 74.86, 12.91], ["Rajkot", 70.80, 22.30],
  ["Bikaner", 73.31, 28.02], ["Jodhpur", 73.02, 26.24], ["Kanpur", 80.33, 26.45], ["Agra", 78.01, 27.18], ["Goa", 73.83, 15.49],
  ["Thiruvananthapuram", 76.94, 8.52], ["Siliguri", 88.43, 26.73], ["Udaipur", 73.71, 24.59], ["Aurangabad", 75.34, 19.88], ["Jabalpur", 79.94, 23.18],
];

export const MapScene = ({ sc, t, at, bg }: SP) => {
  const sh = 700, k = sh / INDIA_H, mw = INDIA_W * k;
  const ox = 540 - mw / 2 + 30, oy = 555;
  const P = (lon: number, lat: number) => { const [x, y] = project(lon, lat); return [ox + x * k, oy + y * k]; };
  const pins: any[] = (sc.pins || []).map((p: any) => {
    const c = CITIES.find((cc) => cc[0].toLowerCase() === String(p.name || "").toLowerCase());
    return { ...p, lon: p.lon ?? (c ? c[1] : 78), lat: p.lat ?? (c ? c[2] : 22) };
  });
  const draw = easeOut(t / 0.8);
  const dark = isDark(bg);
  const spreadT = at(sc.spread_at, 1.0);
  const spread = Math.min(CITIES.length, sc.spread || 0);
  return (
    <Svg>
      <g opacity={draw} transform={`translate(540 900) scale(${0.9 + 0.1 * draw}) translate(-540 -900)`}>
        <g transform={`translate(${ox} ${oy}) scale(${k})`}>
          <path d={INDIA_PATH} fill={dark ? C.mid : "#D8EBCF"} stroke={dark ? C.lime : C.forest} strokeWidth={4 / k} strokeLinejoin="round" />
        </g>
        {Array.from({ length: spread }).map((_, i) => {
          const c = CITIES[i];
          const s = pop(t, spreadT + i * 0.05, 0.3);
          if (s <= 0) return null;
          const [x, y] = P(c[1], c[2]);
          return <circle key={i} cx={x} cy={y} r={11 * s} fill={C.leaf} stroke={C.forest} strokeWidth={3} />;
        })}
        {sc.route && pins.length > 1 && pins.slice(1).map((p, i) => {
          const a = pins[i];
          const [x1, y1] = P(a.lon, a.lat), [x2, y2] = P(p.lon, p.lat);
          const t0 = at(p.at, 0.8 + (i + 1) * 0.7) - 0.5;
          const u = easeInOut((t - t0) / 0.6);
          if (u <= 0) return null;
          return <line key={`r${i}`} x1={x1} y1={y1} x2={x1 + (x2 - x1) * u} y2={y1 + (y2 - y1) * u} stroke={C.leaf} strokeWidth={8} strokeDasharray="16 12" strokeLinecap="round" />;
        })}
        {pins.map((p, i) => {
          const t0 = at(p.at, 0.6 + i * 0.7);
          const s = pop(t, t0, 0.45);
          if (s <= 0) return null;
          const [x, y] = P(p.lon, p.lat);
          const label = p.label || p.name;
          const right = x < 640;
          const lw = String(label).length * 25 + 40;
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={30 * s} fill="none" stroke={p.tone === "loss" ? C.red : C.leaf} strokeWidth={5} opacity={1 - clamp((t - t0) / 1.2)} />
              <g transform={`translate(${x} ${y - (1 - s) * 80})`}>
                <path d="M0 0 C-26 -34 -30 -48 -30 -60 A30 30 0 1 1 30 -60 C30 -48 26 -34 0 0 Z" fill={p.tone === "loss" ? C.red : C.forest} stroke={C.cream} strokeWidth={4} />
                <circle cx={0} cy={-60} r={11} fill={C.cream} />
              </g>
              {label && (
                <g opacity={clamp((t - t0 - 0.2) / 0.3)}>
                  <rect x={right ? x + 40 : x - 40 - lw} y={y - 92} width={lw} height={64} rx={32} fill={C.white} stroke={C.forest} strokeWidth={4} />
                  <text x={right ? x + 40 + lw / 2 : x - 40 - lw / 2} y={y - 48} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={38} fill={C.forest}>{label}</text>
                </g>
              )}
            </g>
          );
        })}
      </g>
    </Svg>
  );
};

// ---------------------------------------------------------------- timeline with dated markers
export const Timeline = ({ sc, t, at, bg }: SP) => {
  const ev: any[] = sc.events || [];
  const gap = 470, y = 930;
  const times = ev.map((e, i) => i === 0 ? Math.min(at(e.at, 0.3), 0.3) : at(e.at, 0.3 + i * 1.2));  // never open on an empty line
  let cur = 0;
  times.forEach((tt, i) => { if (t >= tt) cur = i; });
  // camera glides so the newest event sits in the middle
  // first event centred; afterwards the previous and current events share the screen
  const glide = cur === 0 ? 0 : easeInOut((t - times[cur]) / 0.6);
  const tgt = (k: number) => (k <= 0 ? 0 : (k - 0.5) * gap);
  const camX = tgt(cur - 1) + (tgt(cur) - tgt(cur - 1)) * glide;
  const x0 = 540 - camX;
  const dark = isDark(bg);
  return (
    <>
      <Svg>
        <line x1={0} y1={y} x2={1080} y2={y} stroke={dark ? "rgba(253,250,244,0.4)" : C.forest} strokeWidth={10} strokeLinecap="round" />
        {ev.map((e, i) => {
          const x = x0 + i * gap;
          const s = pop(t, times[i], 0.45);
          if (s <= 0 || x < -200 || x > 1280) return null;
          const col = e.tone === "down" || e.tone === "loss" ? C.red : e.tone === "up" || e.tone === "gain" ? C.leaf : (dark ? C.cream : C.forest);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={34 * s} fill={col} stroke={dark ? C.forest : C.cream} strokeWidth={8} />
              {e.icon && <Thing type={e.icon} x={x} y={y - 260} size={200 * s} label={e.icon_label} />}
            </g>
          );
        })}
      </Svg>
      {ev.map((e, i) => {
        const x = x0 + i * gap;
        const s = pop(t, times[i], 0.45);
        if (s <= 0 || x < -300 || x > 1380) return null;
        const col = e.tone === "down" || e.tone === "loss" ? C.red : e.tone === "up" || e.tone === "gain" ? C.leaf : textOn(bg);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: x - 220, top: e.icon ? y - 140 : y - 170, width: 440, textAlign: "center", whiteSpace: "nowrap", opacity: s, fontFamily: FONT, fontWeight: 900, fontSize: String(e.year).length > 6 ? 60 : String(e.year).length > 4 ? 76 : 100, lineHeight: "110px", color: col }}>{e.year}</div>
            <div style={{ position: "absolute", left: x - 170, top: y + 60, width: 340, opacity: s, transform: `translateY(${(1 - s) * 30}px)` }}>
              <div style={{ background: dark ? "rgba(253,250,244,0.1)" : C.white, border: `5px solid ${col}`, borderRadius: 28, padding: "16px 18px",
                fontFamily: FONT, fontWeight: 700, fontSize: 44, lineHeight: "52px", color: textOn(bg), textAlign: "center" }}>{e.label}</div>
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- split screen: vs / choice / then-now
export const Split = ({ sc, t, at, bg }: SP) => {
  const L = sc.left || {}, R = sc.right || {};
  const mode = sc.mode || "vs";
  const rv = sc.reveal ? at(sc.reveal.at, 99) : 99;
  const revealed = t >= rv;
  const win = sc.reveal?.side;
  const panel = (p: any, side: number) => {
    const s = pop(t, at(p.at, side ? 0.5 : 0.15), 0.45);
    const x = side ? 560 : 60;
    const isWin = revealed && win === (side ? "right" : "left");
    const isLose = revealed && win && !isWin;
    return (
      <div key={side} style={{ position: "absolute", left: x, top: 620, width: 460, height: 560, opacity: s * (isLose ? 0.45 : 1),
        transform: `translateY(${(1 - s) * 60}px) scale(${isWin ? 1.04 : 1})` }}>
        <Card x={0} y={0} w={460} h={560} bg={bg} glow={isWin ? C.leaf : p.tone === "loss" ? C.red : undefined}>
          <Label x={10} y={24} w={428} text={p.label} size={44} bg={bg} />
          <svg width={448} height={300} style={{ position: "absolute", left: 0, top: 120 }}>
            {p.who ? <Person c={resolveChar(p.who)} x={224} y={560} scale={0.6} t={t} expression={p.expression || "neutral"} />
              : <Thing type={p.icon || "question"} x={224} y={150} size={270} label={p.icon_label} sub={p.icon_sub} />}
          </svg>
          {p.value && <Label x={10} y={440} w={428} text={p.value} size={60} weight={900} color={p.tone === "loss" ? C.red : p.tone === "gain" ? C.leaf : undefined} bg={bg} />}
        </Card>
        {isWin && <svg width={140} height={140} style={{ position: "absolute", right: -30, top: -50 }}><Thing type="check" x={70} y={70} size={130} /></svg>}
      </div>
    );
  };
  const mid = pop(t, 0.6, 0.4);
  const ringT = at(sc.question_at, 0.2);
  const ring = clamp((t - ringT) / Math.max(1, (rv < 90 ? rv : ringT + 3) - ringT));
  return (
    <>
      {panel(L, 0)}{panel(R, 1)}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {mode === "then_now" ? (
          <g opacity={mid}><circle cx={540} cy={900} r={60} fill={C.leaf} stroke={C.forest} strokeWidth={6} />
            <path d="M515 900 L560 900 M545 880 L565 900 L545 920" stroke={C.white} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        ) : mode === "choice" && !revealed ? (
          <g><circle cx={540} cy={900} r={74} fill={C.white} stroke={C.forest} strokeWidth={6} />
            <circle cx={540} cy={900} r={60} fill="none" stroke={C.gold} strokeWidth={14} strokeDasharray={`${377 * (1 - ring)} 400`} transform="rotate(-90 540 900)" />
            <text x={540} y={922} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={64} fill={C.forest}>?</text></g>
        ) : (
          <g opacity={mid}><circle cx={540} cy={900} r={64 * backOut(mid)} fill={C.forest} stroke={C.cream} strokeWidth={6} />
            <text x={540} y={918} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill={C.cream}>VS</text></g>
        )}
      </svg>
      {mode === "choice" && sc.question !== false && !revealed && (
        <div style={{ position: "absolute", left: 0, right: 0, top: Z.titleTop + 60, textAlign: "center", opacity: clamp((t - ringT) / 0.3) }}>
          <span style={{ background: C.gold, color: C.forest, borderRadius: 50, padding: "16px 44px", fontFamily: FONT, fontWeight: 900, fontSize: 64 }}>
            {sc.question || "What would you do?"}</span>
        </div>
      )}
      {revealed && sc.reveal?.text && (
        <div style={{ position: "absolute", left: 0, right: 0, top: Z.titleTop + 60, textAlign: "center", transform: `scale(${pop(t, rv, 0.4)})` }}>
          <span style={{ background: C.leaf, color: C.white, borderRadius: 50, padding: "16px 44px", fontFamily: FONT, fontWeight: 900, fontSize: 64 }}>{sc.reveal.text}</span>
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------- object close-up
export const ObjectScene = ({ sc, t, at, bg }: SP) => {
  const action = sc.action || "slam";
  const t0 = at(sc.at, 0.05);
  const u = clamp((t - t0) / 0.45);
  let tf = "", op = 1;
  const base = 540, cy = 900;
  if (t < t0) op = 0;
  if (action === "slam") { const e = u < 0.7 ? easeInOut(u / 0.7) : 1; const sq = u >= 0.7 && u < 1 ? 1 - Math.sin((u - 0.7) / 0.3 * Math.PI) * 0.12 : 1;
    tf = `translate(0 ${(1 - e) * -900}) translate(${base} ${cy + 250}) scale(${1 / sq} ${sq}) translate(${-base} ${-(cy + 250)})`; }
  if (action === "zoom") { const s = 0.3 + 0.7 * backOut(u); tf = `translate(${base} ${cy}) scale(${s}) translate(${-base} ${-cy})`; op = u; }
  if (action === "spin") { const s = Math.cos((1 - easeOut(u)) * Math.PI * 3); tf = `translate(${base} ${cy}) scale(${Math.abs(s) * 0.95 + 0.05} 1) translate(${-base} ${-cy})`; op = u; }
  if (action === "float") { tf = `translate(0 ${Math.sin(t * 2) * 14 + (1 - easeOut(u)) * 60})`; op = u; }
  const dustU = action === "slam" ? clamp((t - t0 - 0.3) / 0.5) : 0;
  const extra: any[] = (sc.extra || []).slice(0, 3);
  const pos = [[220, 1130], [860, 1130], [860, 680]];
  const glow = pop(t, t0 + 0.2, 0.6);
  return (
    <Svg>
      <circle cx={base} cy={cy} r={330 * glow} fill={isDark(bg) ? "rgba(140,203,46,0.14)" : "rgba(99,162,22,0.12)"} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 + t * 0.2;
        return <line key={i} x1={base + Math.cos(a) * 360} y1={cy + Math.sin(a) * 360} x2={base + Math.cos(a) * 420} y2={cy + Math.sin(a) * 420}
          stroke={isDark(bg) ? C.lime : C.leaf} strokeWidth={8} strokeLinecap="round" opacity={0.35 * glow} />;
      })}
      <g transform={tf} opacity={op}>
        <ellipse cx={base} cy={cy + 270} rx={200} ry={28} fill="rgba(0,40,15,0.15)" />
        <Thing type={sc.item || "packet"} x={base} y={cy} size={sc.size || 520} label={sc.label} sub={sc.sub} color={sc.color} />
      </g>
      {dustU > 0 && dustU < 1 && [-1, 1].map((d) => [0, 1, 2].map((k) => (
        <circle key={`${d}${k}`} cx={base + d * (180 + dustU * 160 + k * 40)} cy={cy + 260 - k * 20 - dustU * 40} r={(22 - k * 5) * (1 - dustU)} fill={isDark(bg) ? C.cream : C.sand} />
      )))}
      {extra.map((x, i) => {
        const s = pop(t, at(x.at, 1 + i * 0.5), 0.4);
        if (s <= 0) return null;
        return <Thing key={i} type={x.item || x.type} x={x.x ? 1080 * x.x / 100 : pos[i][0]} y={x.y ? 1920 * x.y / 100 : pos[i][1]} size={(x.size || 220) * s} label={x.label} sub={x.sub} color={x.color} />;
      })}
    </Svg>
  );
};

// ---------------------------------------------------------------- charts: bar / line / stack (where the money goes)
export const Chart = ({ sc, t, at, bg }: SP) => {
  const items: any[] = (sc.items || []).slice(0, 6);
  const type = sc.type || "bar";
  const dark = isDark(bg);
  const max = Math.max(1, ...items.map((i) => Math.abs(Number(i.value) || 0)));
  const unit = sc.unit || "";
  const pre = sc.prefix || "";
  if (type === "stack") {
    // a total bar that splits into parts; the last part (what's left) is leaf green unless loss
    const total = Number(sc.total ?? items.reduce((a, b) => a + Number(b.value || 0), 0));
    const x0 = 120, w = 840, yb = 720, hb = 150;
    let acc = 0;
    return (
      <>
        <Svg>
          <rect x={x0} y={yb} width={w} height={hb} rx={26} fill={dark ? "rgba(253,250,244,0.12)" : C.paper} stroke={dark ? C.cream : C.forest} strokeWidth={6} />
          {items.map((it, i) => {
            const v = Number(it.value || 0), sx = x0 + (acc / total) * w, sw = (v / total) * w;
            acc += v;
            const u = easeOut((t - at(it.at, 0.4 + i * 0.6)) / 0.5);
            if (u <= 0) return null;
            const col = it.tone === "gain" || (i === items.length - 1 && sc.last_is_profit !== false) ? C.leaf : it.tone === "loss" ? C.red : [C.mid, C.gold, "#D9822B", "#2F6FB0", C.grey][i % 5];
            return <rect key={i} x={sx} y={yb} width={Math.max(0, sw * u)} height={hb} fill={col} stroke={C.forest} strokeWidth={4} />;
          })}
        </Svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: yb - 120, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 72, color: textOn(bg) }}>
          {sc.total_label || `${pre}${inr(total)}${unit}`}</div>
        <div style={{ position: "absolute", left: 120, right: 120, top: yb + hb + 40 }}>
          {items.map((it, i) => {
            const u = easeOut((t - at(it.at, 0.4 + i * 0.6)) / 0.4);
            const last = i === items.length - 1 && sc.last_is_profit !== false;
            const col = it.tone === "loss" ? C.red : last || it.tone === "gain" ? C.leaf : textOn(bg);
            return (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT, fontWeight: last ? 900 : 700, fontSize: last ? 54 : 44,
                lineHeight: last ? "74px" : "62px", color: col, opacity: u, transform: `translateX(${(1 - u) * 40}px)` }}>
                <span>{it.label}</span><span>{it.display || `${pre}${inr(Number(it.value || 0), it.decimals || 0)}${unit}`}</span>
              </div>
            );
          })}
        </div>
      </>
    );
  }
  const n = items.length || 1;
  const x0 = 140, x1 = 940, yb = 1150, ht = 460;
  const step = (x1 - x0) / n;
  if (type === "line") {
    const pts = items.map((it, i) => [x0 + step * (i + 0.5), yb - (Number(it.value) / max) * ht]);
    const t0 = at(sc.at, 0.3), d = sc.duration || 2.0;
    const u = clamp((t - t0) / d);
    const segs = (n - 1) * u;
    const down = items.length > 1 && Number(items[n - 1].value) < Number(items[0].value);
    const col = sc.tone === "loss" || (down && sc.tone !== "gain") ? C.red : C.leaf;
    let dpath = "";
    pts.forEach(([x, y], i) => {
      if (i > Math.ceil(segs)) return;
      if (i === 0) dpath = `M${x} ${y}`;
      else if (i <= segs) dpath += ` L${x} ${y}`;
      else { const f = segs - (i - 1); const [px, py] = pts[i - 1]; dpath += ` L${px + (x - px) * f} ${py + (y - py) * f}`; }
    });
    return (
      <>
        <Svg>
          <line x1={x0 - 30} y1={yb} x2={x1 + 30} y2={yb} stroke={dark ? C.cream : C.forest} strokeWidth={6} />
          <path d={dpath} fill="none" stroke={col} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          {pts.map(([x, y], i) => i <= segs + 0.01 ? <circle key={i} cx={x} cy={y} r={16} fill={C.white} stroke={col} strokeWidth={7} /> : null)}
        </Svg>
        {items.map((it, i) => (
          <React.Fragment key={i}>
            <Label x={x0 + step * i} y={yb + 20} w={step} text={it.label} size={36} weight={700} bg={bg} />
            {i <= segs + 0.01 && <Label x={x0 + step * i - 20} y={pts[i][1] - 80} w={step + 40} text={it.display || `${pre}${inr(Number(it.value))}${unit}`} size={40} weight={900} bg={bg} />}
          </React.Fragment>
        ))}
      </>
    );
  }
  // bars
  return (
    <>
      <Svg>
        <line x1={x0 - 30} y1={yb} x2={x1 + 30} y2={yb} stroke={dark ? C.cream : C.forest} strokeWidth={6} />
        {items.map((it, i) => {
          const u = easeOut((t - at(it.at, at(sc.at, 0.3) + i * 0.25)) / 0.7);
          const h = (Math.abs(Number(it.value)) / max) * ht * Math.max(0, u);
          const hi = sc.highlight === i || it.highlight;
          const col = it.tone === "loss" ? C.red : hi || it.tone === "gain" ? C.leaf : dark ? "rgba(253,250,244,0.55)" : C.mid;
          return <rect key={i} x={x0 + step * i + step * 0.15} y={yb - h} width={step * 0.7} height={h} rx={14} fill={col} stroke={C.forest} strokeWidth={4} />;
        })}
      </Svg>
      {items.map((it, i) => {
        const u = easeOut((t - at(it.at, at(sc.at, 0.3) + i * 0.25)) / 0.7);
        const h = (Math.abs(Number(it.value)) / max) * ht * Math.max(0, u);
        return (
          <React.Fragment key={i}>
            <Label x={x0 + step * i - 10} y={yb + 18} w={step + 20} text={it.label} size={n > 4 ? 32 : 38} weight={700} bg={bg} />
            {u > 0.05 && <Label x={x0 + step * i - 20} y={yb - h - 66} w={step + 40} text={it.display || `${pre}${inr(Number(it.value) * Math.min(1, u))}${unit}`} size={n > 4 ? 36 : 44} weight={900} bg={bg} />}
          </React.Fragment>
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- newspaper headline
export const Headline = ({ sc, t, at, bg }: SP) => {
  const u = clamp((t - at(sc.at, 0.05)) / 0.6);
  const e = easeOut(u);
  const rot = (1 - e) * 540 - 4, s = 0.2 + 0.8 * backOut(u);
  const txt = String(sc.text || "");
  const fs = txt.length > 46 ? 58 : txt.length > 30 ? 66 : 78;
  return (
    <div style={{ position: "absolute", left: 110, top: 600, width: 860, height: 600, transform: `rotate(${rot}deg) scale(${s})`, opacity: clamp(u * 3) }}>
      <div style={{ position: "absolute", inset: 0, background: "#F7F3E8", border: `5px solid ${C.forest}`, borderRadius: 10, boxShadow: "0 24px 50px rgba(0,30,10,0.3)" }} />
      <div style={{ position: "absolute", left: 30, right: 30, top: 18, textAlign: "center", fontFamily: "Georgia, serif", fontWeight: 900, fontSize: 52, color: C.ink, letterSpacing: 2 }}>
        {sc.paper || "THE MARKET DAILY"}</div>
      <div style={{ position: "absolute", left: 30, right: 30, top: 88, height: 4, background: C.ink }} />
      <div style={{ position: "absolute", left: 30, right: 30, top: 96, display: "flex", justifyContent: "space-between", fontFamily: FONT, fontWeight: 600, fontSize: 22, color: C.ink }}>
        <span>{sc.date || ""}</span><span>{sc.place || "INDIA"}</span></div>
      <div style={{ position: "absolute", left: 30, right: 30, top: 128, height: 2, background: C.ink }} />
      <div style={{ position: "absolute", left: 34, right: 34, top: 146, fontFamily: FONT, fontWeight: 900, fontSize: fs, lineHeight: `${fs * 1.08}px`, color: sc.tone === "loss" ? C.red : C.ink }}>{txt}</div>
      <div style={{ position: "absolute", left: 34, width: 380, bottom: 30, height: 200, background: "#E3DDCB", border: `3px solid ${C.ink}` }}>
        <svg width={374} height={194}><Thing type={sc.icon || "chart_down"} x={187} y={97} size={170} label={sc.icon_label} /></svg>
      </div>
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 440, right: 34, bottom: 40 + i * 26, height: 10, background: "#CFC8B4", borderRadius: 5, width: i === 0 ? 220 : undefined }} />
      ))}
    </div>
  );
};
