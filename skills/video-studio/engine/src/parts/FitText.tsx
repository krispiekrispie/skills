import React, {useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

/**
 * Text that can never overflow its box: shrinks font-size until the wrapped text fits
 * (checks both height and width, so one very long word also shrinks the font).
 */
export const FitText: React.FC<{
  text: string; maxW: number; maxH: number; max: number; min?: number;
  style?: React.CSSProperties; align?: 'left' | 'center' | 'right';
}> = ({text, maxW, maxH, max, min = 18, style, align = 'center'}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(max);
  const [handle] = useState(() => delayRender('fit-text'));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let s = max;
    el.style.fontSize = s + 'px';
    while (s > min && (el.offsetHeight > maxH + 1 || el.scrollWidth > maxW + 1)) {
      s -= 2;
      el.style.fontSize = s + 'px';
    }
    setSize(s);
    continueRender(handle);
  }, [text, maxW, maxH, max, min, handle]);
  return (
    <div style={{width: maxW, height: maxH, display: 'flex', alignItems: 'center', justifyContent: align === 'center' ? 'center' : align === 'left' ? 'flex-start' : 'flex-end'}}>
      <div ref={ref} style={{width: '100%', textAlign: align, fontSize: size, lineHeight: 1.08, overflowWrap: 'normal', wordBreak: 'normal', hyphens: 'manual', ...style}} data-fit={size}>
        {text}
      </div>
    </div>
  );
};
