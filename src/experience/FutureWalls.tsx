import { useEffect, useRef, type RefObject } from 'react';
import type { Frame, Input, Vec3 } from './types';

/** Project wall exhibits through the same camera as the CPU panorama. */
export default function FutureWalls({ frames, camera, input, onAction }: {
  frames: Frame[]; camera: Vec3; input: RefObject<Input>; onAction: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const render = () => {
      raf = requestAnimationFrame(render);
      if (!root.current) return;
      const { width, height } = root.current.getBoundingClientRect();
      if (!width || !height) return;
      const { yaw, pitch } = input.current;
      const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
      const f = Math.tan(Math.PI * 70 / 360);
      frames.forEach((frame, index) => {
        const el = root.current!.children[index] as HTMLElement;
        const rot = frame.rotation[1];
        const points = [[-1.33, 1.93], [1.33, 1.93], [1.33, -2.71], [-1.33, -2.71]].map(([x,y]) => {
          const dx = frame.position[0] + x * Math.cos(rot) - camera[0];
          const dy = frame.position[1] + y - camera[1];
          const dz = frame.position[2] - x * Math.sin(rot) - camera[2];
          const depth = dx * sy * cp + dy * sp - dz * cy * cp;
          return [(1 + (dx * cy + dz * sy) / depth / f / (width / height)) * width / 2,
            (1 - (-dx * sy * sp + dy * cp + dz * cy * sp) / depth / f) * height / 2, depth];
        });
        const visible = points.every(p => p[2] > .15);
        el.style.visibility = visible ? 'visible' : 'hidden';
        el.inert = !visible;
        if (!visible) return;
        const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = points;
        const dx1=x1-x2, dx2=x3-x2, dy1=y1-y2, dy2=y3-y2;
        const sx=x0-x1+x2-x3, syy=y0-y1+y2-y3, den=dx1*dy2-dx2*dy1;
        if (Math.abs(den) < .001) { el.style.visibility='hidden'; el.inert=true; return; }
        const g=(sx*dy2-dx2*syy)/den, h=(dx1*syy-sx*dy1)/den;
        const m=[(x1-x0+g*x1)/665,(y1-y0+g*y1)/665,0,g/665,
          (x3-x0+h*x3)/1160,(y3-y0+h*y3)/1160,0,h/1160,
          0,0,1,0,x0,y0,0,1];
        el.style.transform=`matrix3d(${m.join(',')})`;
      });
    };
    raf=requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [frames, camera, input]);
  return <div className="future-walls" ref={root} aria-label="Four dreams for our future">
    {frames.map(frame => <button key={frame.id} className="future-wall-exhibit"
      aria-label={`Look closer: ${frame.label}`} onPointerDown={e=>e.stopPropagation()}
      onClick={()=>onAction(frame.id)}>
      <span className="future-wall-frame"><img src={frame.photo!.src} alt={frame.label} draggable={false}/></span>
      <span className="future-wall-plaque"><strong>{frame.label}</strong><span>{frame.subtitle}</span></span>
    </button>)}
  </div>;
}
