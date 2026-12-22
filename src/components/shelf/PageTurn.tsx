import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

const bands = 10;
const steps = 36;
const shadowWidth = 128;

export interface DragMotion {
  progress: number;
  lift: number;
  released?: boolean;

}

interface PageTurnProps {
  drag?: DragMotion;
  syncRef: RefObject<(() => void) | null>;
  forward: boolean;
  single: boolean;
  front: ReactNode;
  back: ReactNode;
  finish: (commit: boolean) => void;
}

export function PageTurn({ forward, single, front, back, finish, drag, syncRef }: PageTurnProps) {
  const leaf = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const paper = leaf.current!;
    const width = paper.getBoundingClientRect().width;
    const frames: Keyframe[][] = Array.from({ length: bands }, () => []);
    const cast: Keyframe[] = [];
    const travel: number[] = [];
    const duration = single ? 430 : 550;

    for (let frame = 0; frame <= steps; frame++) {
      const t = frame / steps;
      const eased = t * t * (3 - 2 * t);
      // The same sheet travels in reverse when going back a spread.
      const progress = (forward ? eased : 1 - eased) * (single ? .62 : 1);
      const bend = Math.sin(Math.PI * progress);
      let x = 0;
      let z = 0;

      // Integrate the local tangent along the paper. Each band starts at the
      // previous band's free edge, so the text bends without stretching.
      for (let i = 0; i < bands; i++) {
        const u = (i + .5) / bands;
        const angle = progress * Math.PI + bend * (.31 - .63 * u * u);
        frames[i].push({
          transform: `translate3d(${x}px,0,${z}px) rotateY(${-angle}rad) translateX(${-100*i/bands}%)`,
        });
        x += Math.cos(angle) * width / bands;
        z += Math.sin(angle) * width / bands;
      }

      // The penumbra broadens and softens as the free edge lifts off the page.
      const softness = 7 + 0.15 * z;
      const edge = x / (1 - z / 3600) + (single ? width / 2 * (1 - 1 / (1 - z / 3600)) : 0);
      // The edge travels nonlinearly in screen space. Invert this curve
      // while dragging so the corner tracks the pointer rather than a clock.
      const position = single ? edge / width : .5 + edge / (2 * width);
      travel.push(Math.max(travel[frame - 1] ?? 0, Math.min(1, forward ? 1 - position : position)));
      const offset = Math.sign(x) * softness * .28;
      cast.push({
        transform: `translateX(${edge + offset - softness}px) scaleX(${2 * softness / shadowWidth})`,
        opacity: Math.sin(t * Math.PI) * (.35 - .12 * bend),
      });
    }

    const timing: KeyframeAnimationOptions = { duration, fill: "both" };
    const animations = frames.map((keys, i) => paper.children[i].animate(keys, timing));
    shadow.current!.style.width = shadowWidth + "px";
    const shade = shadow.current!.animate(cast, timing);
    animations.push(shade);
    shade.onfinish = () => finish(drag?.released ?? true);
    if (drag) {
      animations.forEach(animation => animation.pause());
      syncRef.current = () => {
        const progress = drag.progress;
        const end = travel.findIndex(value => value >= progress);
        const i = end < 0 ? steps : Math.max(1, end);
        const fraction = (progress - travel[i-1]) / (travel[i] - travel[i-1] || 1);
        const time = progress <= 0 ? 0 : progress >= 1 ? duration : duration * (i - 1 + fraction) / steps;
        // A small shear lifts the grabbed edge without detaching the spine.
        const skew = Math.atan(drag.lift / width);
        paper.style.transform = `skewY(${skew}rad)`;
        for (const animation of animations) animation.currentTime = time;
        if (drag.released === undefined) return;
        paper.style.transition = "transform 180ms ease-out";
        paper.style.transform = "none";
        if (time <= 0 || time >= duration) {
          finish(drag.released);
          return;
        }
        for (const animation of animations) {
          animation.playbackRate = drag.released ? 1 : -1;
          animation.play();
        }
      };
      syncRef.current();
    }
    return () => {
      syncRef.current = null;
      shade.onfinish = null;
      animations.forEach(animation => animation.cancel());
    };
  }, [forward, single, finish, drag, syncRef]);

  return <>
    <div className="page-shadow" aria-hidden="true"><div ref={shadow} /></div>
    <div className="reader-leaf" ref={leaf} aria-hidden="true">
      {Array.from({ length: bands }, (_, i) => {
        const near = 100 * i / bands;
        const far = 100 - 100 * (i + 1) / bands;
        return <div className="page-band" key={i}>
          <div style={{ clipPath: `inset(0 calc(${far}% - .45px) 0 calc(${near}% - .45px))` }}>{front}</div>
          {!single && <div style={{ clipPath: `inset(0 calc(${near}% - .45px) 0 calc(${far}% - .45px))` }}>{back}</div>}
        </div>;
      })}
    </div>
  </>;
}
