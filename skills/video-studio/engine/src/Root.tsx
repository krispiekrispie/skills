import React from 'react';
import {Composition} from 'remotion';
import {VideoComp} from './Video';
import {computeTimeline} from './timeline.mjs';
import type {Props} from './types';

// Used only for `remotion studio` preview. Real renders pass --props=<project>/build/props.json
const demo: Props = {
  spec: {
    lang: 'en', format: '9:16', style: 'pop', captions: false,
    scenes: [
      {type: 'title', text: 'Video Studio', sub: 'local · free · code', emoji: '🎬', sec: 3},
      {type: 'bullets', title: 'Why it works', items: ['Spec in, MP4 out', 'Offline voice', 'Auto QA'], sec: 4},
    ],
  },
  voices: [null, null],
};

export const Root: React.FC = () => (
  <Composition
    id="Video"
    component={VideoComp}
    durationInFrames={150}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={demo}
    calculateMetadata={({props}) => {
      const t = computeTimeline(props as Props);
      return {durationInFrames: t.total, fps: t.fps, width: t.width, height: t.height};
    }}
  />
);
