import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { C, FONT, FPS, backOut, clamp, easeOut } from "./theme";

// Sign-off: cream card, the logo rises in (mountains first, then the sun), wordmark and site underneath.
export const EndCard = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const fade = easeOut(t / 0.3);
  const rise = clamp(t / 0.9);          // mountains reveal bottom-up
  const sc = 0.82 + 0.18 * backOut(clamp(t / 0.7));
  const word = easeOut((t - 0.6) / 0.4), url = easeOut((t - 0.95) / 0.4);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(90% 60% at 50% 40%, ${C.cream} 0%, ${C.paper} 100%)`, opacity: fade }}>
      <div style={{ position: "absolute", left: 290, top: 470, width: 500, height: 500, transform: `scale(${sc})` }}>
        <div style={{ width: 500, height: 500, clipPath: `inset(${(1 - rise) * 100}% 0 0 0)` }}>
          <Img src={staticFile("logo.png")} style={{ width: 500, height: 500, clipPath: "circle(49% at 50% 50%)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1030, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 120,
        letterSpacing: -2, color: C.forest, opacity: word, transform: `translateY(${(1 - word) * 30}px)` }}>vigocrest</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1190, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 52,
        color: C.leaf, opacity: url, transform: `translateY(${(1 - url) * 20}px)` }}>vigocrest.com</div>
    </AbsoluteFill>
  );
};
