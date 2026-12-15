import { C, FONT, Z, easeOut } from "./theme";
import type { Chunk } from "./Reel";

// Word-timed captions, 2-4 words at a time, in a fixed safe zone above Instagram's UI.
// Cream words on a forest pill; the word being spoken turns leaf green.
export const Captions = ({ chunks, t, hookEnd, bg }: { chunks: Chunk[]; t: number; hookEnd: number; bg?: string }) => {
  if (t < hookEnd + 0.05) return null;
  const ch = chunks.find((c) => c.start <= t && t < c.hold);
  if (!ch) return null;
  const e = easeOut((t - ch.start) / 0.14);
  const n = ch.words.map((w) => w.w).join(" ").length;
  const fs = n > 22 ? 66 : 74;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: Z.capTop, display: "flex", justifyContent: "center",
      transform: `translateY(${(1 - e) * 14}px)`, opacity: 0.25 + 0.75 * e }}>
      <div style={{ maxWidth: 900, padding: "14px 34px 18px", borderRadius: 34, background: "rgba(0,59,20,0.88)",
        boxShadow: "0 10px 30px rgba(0,30,10,0.25)", display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 18 }}>
        {ch.words.map((w, i) => {
          const active = w.start - 0.03 <= t && t < w.end + 0.06;
          return (
            <span key={i} style={{ fontFamily: FONT, fontWeight: 800, fontSize: fs, lineHeight: `${fs * 1.18}px`,
              color: active ? C.lime : C.cream, display: "inline-block" }}>{w.w}</span>
          );
        })}
      </div>
    </div>
  );
};
