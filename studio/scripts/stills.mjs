// Render a few still frames of the reel (and the cover) from one bundle, for quick visual checks.
//   node scripts/stills.mjs OUTDIR 1.2 5.0 9.7 ...   (times in seconds; "cover" renders the cover)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "path";
import fs from "fs";

const [out, ...times] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const plan = JSON.parse(fs.readFileSync("public/plan.json", "utf8"));
const browserExecutable = process.env.REMOTION_BROWSER || null;
const reel = await selectComposition({ serveUrl, id: "Reel", inputProps: { plan }, browserExecutable });
for (const t of times) {
  if (t === "cover") {
    const cv = await selectComposition({ serveUrl, id: "Cover", inputProps: { cover: plan.cover }, browserExecutable });
    await renderStill({ composition: cv, serveUrl, output: path.join(out, "cover.png"), inputProps: { cover: plan.cover }, browserExecutable });
    console.log("cover.png");
    continue;
  }
  const frame = Math.min(reel.durationInFrames - 1, Math.round(Number(t) * 30));
  const file = path.join(out, `f_${String(frame).padStart(5, "0")}.png`);
  await renderStill({ composition: reel, serveUrl, output: file, frame, inputProps: { plan }, browserExecutable, imageFormat: "png" });
  console.log(file);
}
