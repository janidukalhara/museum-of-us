import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowUp, Heart, Plus, Play } from "lucide-react";
import FutureWalls from "./FutureWalls";
import type { Frame, Input, Vec3 } from "./types";
export type Hotspot = {
  id: string;
  position: Vec3;
  kind: "photo" | "door" | "heart" | "screen";
  label: string;
};
export default function PanoramaView({
  src,
  input,
  camera,
  hotspots,
  futureFrames = [],
  cinema,
  onAction,
}: {
  src: string;
  input: RefObject<Input>;
  camera: Vec3;
  hotspots: Hotspot[];
  futureFrames?: Frame[];
  cinema?: { open: boolean; reduced: boolean; video: HTMLVideoElement | null };
  onAction: (id: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    wrapper = useRef<HTMLDivElement>(null),
    spots = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    [error, setError] = useState(false);
  const screen = useRef<HTMLDivElement>(null),
    film = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ camera, hotspots, cinema });
  latest.current = { camera, hotspots, cinema };
  useEffect(() => {
    let disposed = false,
      raf = 0;
    setReady(false);
    setError(false);
    const im = new Image();
    im.src = src;
    im.onload = () => {
      if (disposed || !canvas.current || !wrapper.current) return;
      const off = document.createElement("canvas");
      off.width = im.width;
      off.height = im.height;
      const oc = off.getContext("2d", { willReadFrequently: true })!;
      oc.drawImage(im, 0, 0);
      const pixels = oc.getImageData(0, 0, im.width, im.height).data;
      const c = canvas.current,
        ctx = c.getContext("2d", { alpha: false })!;
      let rays: Float32Array,
        output: ImageData,
        w = 0,
        h = 0,
        prevYaw = 99,
        prevPitch = 99,
        last = 0;
      const render = (time: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(render);
        if (time - last < 42) return;
        last = time;
        const rect = wrapper.current!.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;
        const viewF = Math.tan((Math.PI * 70) / 360) * (latest.current.cinema ? Math.max(1, rect.height / rect.width) : 1);
        const nw = Math.min(1280, Math.round(rect.width)),
          nh = Math.max(
            1,
            Math.min(1600, Math.round((nw * rect.height) / rect.width)),
          );
        if (nw !== w || nh !== h) {
          w = nw;
          h = nh;
          c.width = w;
          c.height = h;
          output = ctx.createImageData(w, h);
          rays = new Float32Array(w * h * 3);
          const f = viewF,
            aspect = w / h;
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const xx = ((2 * (x + 0.5)) / w - 1) * aspect * f,
                yy = (1 - (2 * (y + 0.5)) / h) * f,
                l = Math.sqrt(xx * xx + yy * yy + 1),
                i = (y * w + x) * 3;
              rays[i] = xx / l;
              rays[i + 1] = yy / l;
              rays[i + 2] = 1 / l;
            }
          prevYaw = 99;
        }
        const { yaw, pitch, turn, blocked } = input.current;
        if (turn && !blocked) input.current.yaw += turn * 0.035;
        const sy = Math.sin(yaw),
          cy = Math.cos(yaw),
          sp = Math.sin(pitch),
          cp = Math.cos(pitch);
        if (yaw !== prevYaw || pitch !== prevPitch) {
          const data = output.data;
          for (let i = 0, j = 0; i < rays.length; i += 3, j += 4) {
            const rx = rays[i],
              ry = rays[i + 1],
              rz = rays[i + 2],
              dx = rx * cy - ry * sy * sp + rz * sy * cp,
              dy = ry * cp + rz * sp,
              dz = rx * sy + ry * cy * sp - rz * cy * cp;
            const u =
                (((0.5 + Math.atan2(dx, -dz) / (2 * Math.PI)) % 1) + 1) % 1,
              v = 0.5 - Math.asin(Math.max(-1, Math.min(1, dy))) / Math.PI,
              fx = u * im.width,
              fy = Math.min(im.height - 1, v * im.height),
              x0 = Math.floor(fx),
              y0 = Math.floor(fy),
              x1 = (x0 + 1) % im.width,
              y1 = Math.min(im.height - 1, y0 + 1),
              ax = fx - x0,
              ay = fy - y0,
              p00 = (y0 * im.width + x0) * 4,
              p10 = (y0 * im.width + x1) * 4,
              p01 = (y1 * im.width + x0) * 4,
              p11 = (y1 * im.width + x1) * 4;
            for (let k = 0; k < 3; k++)
              data[j + k] =
                (pixels[p00 + k] * (1 - ax) + pixels[p10 + k] * ax) * (1 - ay) +
                (pixels[p01 + k] * (1 - ax) + pixels[p11 + k] * ax) * ay;
            data[j + 3] = 255;
          }
          ctx.putImageData(output, 0, 0);
          prevYaw = yaw;
          prevPitch = pitch;
        }
        const f = viewF;
        const { camera: cam, hotspots: hs } = latest.current;
        // Project a physical cinema plane into the same eye-level 360° camera.
        if (screen.current && latest.current.cinema) {
          const points = [
            [-7.27, 6.55, -76.4],
            [-7.27, 6.55, -87.6],
            [-7.27, 0.75, -87.6],
            [-7.27, 0.75, -76.4],
          ].map((p) => {
            const dx = p[0] - cam[0],
              dy = p[1] - cam[1],
              dz = p[2] - cam[2];
            const depth = dx * sy * cp + dy * sp - dz * cy * cp;
            return [
              ((1 +
                (dx * cy + dz * sy) / depth / f / (rect.width / rect.height)) *
                rect.width) /
                2,
              ((1 - (-dx * sy * sp + dy * cp + dz * cy * sp) / depth / f) *
                rect.height) /
                2,
              depth,
            ];
          });
          const visible = points.every((p) => p[2] > 0.15);
          screen.current.style.visibility = visible ? "visible" : "hidden";
          if (visible) {
            const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
            const dx1 = x1 - x2,
              dx2 = x3 - x2,
              dy1 = y1 - y2,
              dy2 = y3 - y2,
              ssx = x0 - x1 + x2 - x3,
              ssy = y0 - y1 + y2 - y3,
              den = dx1 * dy2 - dx2 * dy1;
            const g = (ssx * dy2 - dx2 * ssy) / den,
              hh = (dx1 * ssy - ssx * dy1) / den;
            const m = [
              (x1 - x0 + g * x1) / 1120,
              (y1 - y0 + g * y1) / 1120,
              0,
              g / 1120,
              (x3 - x0 + hh * x3) / 580,
              (y3 - y0 + hh * y3) / 580,
              0,
              hh / 580,
              0,
              0,
              1,
              0,
              x0,
              y0,
              0,
              1,
            ];
            screen.current.style.transform = `matrix3d(${m.join(",")})`;
            const video = latest.current.cinema.video;
            if (film.current && video && video.readyState >= 2) {
              film.current.getContext("2d")?.drawImage(video, 0, 0, 854, 480);
              film.current.style.opacity = latest.current.cinema.open
                ? "1"
                : "0";
            }
          }
        }

        Array.from(spots.current?.children || []).forEach((node, i) => {
          const hspt = hs[i];
          if (!hspt) return;
          const dx = hspt.position[0] - cam[0],
            dy = hspt.position[1] - cam[1],
            dz = hspt.position[2] - cam[2],
            depth = dx * sy * cp + dy * sp - dz * cy * cp,
            sx = dx * cy + dz * sy,
            uy = -dx * sy * sp + dy * cp + dz * cy * sp;
          const el = node as HTMLElement;
          el.style.visibility = depth > 0.1 ? "visible" : "hidden";
          el.style.left = `${50 + (sx / depth / f / (rect.width / rect.height)) * 50}%`;
          el.style.top = `${50 - (uy / depth / f) * 50}%`;
        });
      };
      setReady(true);
      raf = requestAnimationFrame(render);
    };
    im.onerror = () => setError(true);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [src, input]);
  return (
    <div className={`panorama ${ready ? "ready" : ""}`} ref={wrapper}>
      <canvas ref={canvas} />
      {cinema && (
        <div
          className={`pano-cinema ${cinema.open ? "curtains-open" : ""} ${cinema.reduced ? "instant" : ""}`}
          ref={screen}
          aria-hidden="true"
        >
          <div className="pano-film">
            <canvas ref={film} width={854} height={480} />
          </div>
          <div className="pano-curtain left" />
          <div className="pano-curtain right" />
        </div>
      )}
      {futureFrames.length > 0 && <FutureWalls frames={futureFrames} camera={camera} input={input} onAction={onAction} />}
      <div className="pano-spots" ref={spots}>
        {hotspots.map((h) => (
          <button
            key={h.id}
            className={`world-hotspot ${h.kind}`}
            aria-label={h.label}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onAction(h.id)}
          >
            {h.kind === "screen" ? (
              <Play size={18} />
            ) : h.kind === "photo" ? (
              <Plus size={17} />
            ) : h.kind === "heart" ? (
              <Heart size={19} />
            ) : (
              <ArrowUp size={19} />
            )}
            <span>{h.label}</span>
          </button>
        ))}
      </div>
      {!ready && (
        <div className="world-loading">
          {error
            ? "This room could not load. Try another room from the map."
            : "Lighting the gallery…"}
        </div>
      )}
    </div>
  );
}
