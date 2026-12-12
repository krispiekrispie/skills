// Plain ESM so BOTH the Remotion bundle (calculateMetadata/render) and the Node CLI (music length, QA) use the same math.
export const DIMS = {'9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080]};

/** @param {{spec: any, voices: (any|null)[]}} p */
export function computeTimeline(p) {
  const {spec, voices} = p;
  const fps = spec.fps ?? 30;
  const [width, height] = DIMS[spec.format];
  const tf = spec.transitionFrames ?? 12;
  const n = spec.scenes.length;
  const transIn = spec.scenes.map((s, i) => (i === 0 || s.transition === 'none' ? 0 : tf));
  const scenes = [];
  let cursor = 0;
  for (let i = 0; i < n; i++) {
    const s = spec.scenes[i];
    const v = voices[i];
    const voiceFrames = v ? Math.ceil(v.dur * fps) : 0;
    const transOutNext = i + 1 < n ? transIn[i + 1] : 0;
    const lead = transIn[i] + 5; // voice starts once the transition is mostly done
    const minFrames = Math.round((s.sec ?? 2.5) * fps);
    const need = v ? lead + voiceFrames + Math.round(0.3 * fps) + transOutNext : 0;
    const frames = Math.max(minFrames + transIn[i] + transOutNext, need);
    const start = i === 0 ? 0 : cursor - transIn[i];
    scenes.push({start, frames, transIn: transIn[i], voiceStart: start + lead, voiceFrames});
    cursor = start + frames;
  }
  return {fps, width, height, scenes, total: Math.max(1, cursor), tf};
}
