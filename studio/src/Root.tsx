import { Composition, Still, staticFile } from "remotion";
import { Reel, ReelProps } from "./Reel";
import { Cover, CoverProps } from "./Cover";
import { FPS, W, H } from "./theme";

export const RemotionRoot = () => (
  <>
    <Composition id="Reel" component={Reel} fps={FPS} width={W} height={H} durationInFrames={300}
      defaultProps={{ plan: null } as ReelProps}
      calculateMetadata={async ({ props }) => {
        const plan = props.plan ?? (await (await fetch(staticFile("plan.json"))).json());
        return { durationInFrames: Math.round(plan.T * FPS), props: { ...props, plan } };
      }} />
    <Still id="Cover" component={Cover} width={W} height={H}
      defaultProps={{ cover: null } as CoverProps}
      calculateMetadata={async ({ props }) => {
        const cover = props.cover ?? (await (await fetch(staticFile("plan.json"))).json()).cover;
        return { props: { ...props, cover } };
      }} />
  </>
);
