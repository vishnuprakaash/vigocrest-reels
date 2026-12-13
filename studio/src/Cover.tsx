import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FONT, isDark, textOn } from "./theme";
import { Thing } from "./Things";
import { Person, resolveChar } from "./Character";

// Cover image for the grid and Reels tab. Everything important sits inside the centre 3:4 crop (y 240-1680).
// cover: { title: "₹3 BEAT the giants", key: "BEAT", item?: "packet", item_label?, who?: "ramesh", expression?, bg: "cream"|"forest", tag: "STORY" }
export type CoverProps = { cover: any };

export const Cover = ({ cover }: CoverProps) => {
  const c = cover || {};
  const bg = c.bg === "forest" ? "forest" : "cream";
  const dark = isDark(bg);
  const words = String(c.title || "").split(/\s+/).filter(Boolean);
  const key = String(c.key || "").toLowerCase();
  const len = String(c.title || "").length;
  const fs = len > 22 ? 118 : len > 15 ? 136 : 156;
  return (
    <AbsoluteFill style={{ background: dark ? `radial-gradient(100% 70% at 50% 45%, ${C.mid} 0%, ${C.forest} 100%)` : `radial-gradient(100% 70% at 50% 45%, #FFFFFF 0%, ${C.cream} 55%, ${C.paper} 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${dark ? "rgba(140,203,46,0.12)" : "rgba(1,77,37,0.08)"} 4px, transparent 4.5px)`, backgroundSize: "64px 64px" }} />
      {c.tag && <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center" }}>
        <span style={{ background: C.leaf, color: C.white, fontFamily: FONT, fontWeight: 800, fontSize: 44, letterSpacing: 3, padding: "12px 34px", borderRadius: 40 }}>{c.tag}</span></div>}
      <div style={{ position: "absolute", left: 60, right: 60, top: 400, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 28 }}>
        {words.map((w, i) => {
          const hit = key && w.toLowerCase().replace(/[^\w₹]/g, "").includes(key.replace(/[^\w₹]/g, ""));
          return <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: fs, lineHeight: `${fs * 1.08}px`, letterSpacing: -3,
            color: hit ? (c.key_color === "red" ? C.red : C.leaf) : textOn(bg), textTransform: "uppercase",
            textShadow: dark ? "0 8px 30px rgba(0,0,0,0.35)" : "0 6px 0 rgba(0,59,20,0.08)" }}>{w}</span>;
        })}
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <circle cx={540} cy={1230} r={330} fill={dark ? "rgba(140,203,46,0.16)" : "rgba(99,162,22,0.14)"} />
        {c.who ? <Person c={resolveChar(c.who)} x={540} y={1980} scale={1.15} t={0.5} expression={c.expression || "shocked"} gesture={c.gesture || "none"} />
          : <Thing type={c.item || "rupee"} x={540} y={1230} size={520} label={c.item_label} sub={c.item_sub} color={c.item_color} />}
        {c.stamp && <g transform="translate(540 1300) rotate(-12)"><rect x={-260} y={-70} width={520} height={140} rx={16} fill="rgba(192,57,43,0.1)" stroke={C.red} strokeWidth={12} />
          <text x={0} y={30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={88} fill={C.red}>{c.stamp}</text></g>}
      </svg>
      <Img src={staticFile("logo.png")} style={{ position: "absolute", right: 70, top: 1500, width: 150, height: 150, borderRadius: 75, clipPath: "circle(48% at 50% 50%)" }} />
      <div style={{ position: "absolute", left: 70, top: 1550, fontFamily: FONT, fontWeight: 800, fontSize: 44, color: textOn(bg), opacity: 0.85 }}>@vigocrest</div>
    </AbsoluteFill>
  );
};
