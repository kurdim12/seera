import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { Film2, FRAMES2 } from "./v2/Film2";
import { Film3, FRAMES3 } from "./v3/Film3";
import { FPS, TOTAL_FRAMES } from "./timeline";

export const Root: React.FC = () => (
  <>
    <Composition id="SeeraV3" component={Film3} defaultProps={{ cut: "full" as const }} durationInFrames={FRAMES3.full} fps={30} width={1920} height={1080} />
    <Composition id="SeeraV3Short" component={Film3} defaultProps={{ cut: "short" as const }} durationInFrames={FRAMES3.short} fps={30} width={1920} height={1080} />
    <Composition id="Seera2" component={Film2} durationInFrames={FRAMES2} fps={30} width={1920} height={1080} />
    <Composition id="Seera" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
  </>
);
