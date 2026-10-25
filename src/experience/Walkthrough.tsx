import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture, Float, Sparkles, Html } from "@react-three/drei";
import * as THREE from "three";
import type { Command, Frame, Input, Layout, Vec3 } from "./types";
import { centers } from "./types";
import FutureFrame from "./FutureFrame";
import type { Photo } from "../content";
function Building({
  entered,
  curtainsOpen,
}: {
  entered: boolean;
  curtainsOpen: boolean;
}) {
  const { scene } = useGLTF("/models/museum-v2.glb", "/draco/");
  const clone = useMemo(() => {
    const s = scene.clone(true);
    s.traverse((o) => {
      if (o.name.startsWith("Photo_")) o.visible = false;
      if (o instanceof THREE.Mesh) {
        o.castShadow = false;
        o.receiveShadow = true;
      }
    });
    return s;
  }, [scene]);
  useFrame((_, dt) => {
    const l = clone.getObjectByName("DoorLeftPivot"),
      r = clone.getObjectByName("DoorRightPivot");
    if (l)
      l.rotation.y = THREE.MathUtils.damp(
        l.rotation.y,
        entered ? -1.45 : 0,
        2,
        dt,
      );
    if (r)
      r.rotation.y = THREE.MathUtils.damp(
        r.rotation.y,
        entered ? 1.45 : 0,
        2,
        dt,
      );
    for (const n of ["CurtainLeft", "CurtainRight"]) {
      const c = clone.getObjectByName(n);
      if (c)
        c.scale.z = THREE.MathUtils.damp(
          c.scale.z,
          curtainsOpen ? 0.06 : 1,
          2,
          dt,
        );
    }
  });
  return <primitive object={clone} />;
}
function Photograph({
  frame,
  onSelect,
}: {
  frame: Frame;
  onSelect: (p: Photo, f: Frame) => void;
}) {
  const t = useTexture(frame.photo!.src);
  t.colorSpace = THREE.SRGBColorSpace;
  const p = frame.photo!,
    ratio = p.width / p.height,
    w = Math.min(frame.width, frame.height * ratio),
    h = w / ratio;
  return (
    <group position={frame.position} rotation={frame.rotation}>
      <mesh position={[0, 0, -0.005]}>
        <planeGeometry args={[frame.width, frame.height]} />
        <meshBasicMaterial color="#11110e" />
      </mesh>
      <mesh
        position={[0, 0, 0.012]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(p, frame);
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "auto")}
      >
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={t} toneMapped={false} />
      </mesh>
    </group>
  );
}
const heartShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.38);
  s.bezierCurveTo(-0.1, -0.27, -0.55, 0.03, -0.48, 0.32);
  s.bezierCurveTo(-0.4, 0.61, -0.08, 0.58, 0, 0.35);
  s.bezierCurveTo(0.08, 0.58, 0.4, 0.61, 0.48, 0.32);
  s.bezierCurveTo(0.55, 0.03, 0.1, -0.27, 0, -0.38);
  return s;
})();
function Keepsake({
  position,
  onClick,
}: {
  position: Vec3;
  onClick: () => void;
}) {
  return (
    <group position={position}>
      <Float speed={1.5} floatIntensity={0.35} rotationIntensity={0.3}>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 7) onClick();
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "auto")}
        >
          <extrudeGeometry
            args={[
              heartShape,
              {
                depth: 0.15,
                bevelEnabled: true,
                bevelSegments: 3,
                steps: 1,
                bevelSize: 0.035,
                bevelThickness: 0.035,
              },
            ]}
          />
          <meshStandardMaterial
            color="#e4b764"
            metalness={0.7}
            roughness={0.23}
            emissive="#5c3213"
            emissiveIntensity={0.5}
          />
        </mesh>
      </Float>
      <Sparkles count={30} size={2} scale={2} color="#ffe5a9" />
      <Html position={[0, -0.7, 0]} center>
        <span className="object-label">A LITTLE SOMETHING FOR YOU</span>
      </Html>
    </group>
  );
}
function Screen({
  frame,
  video,
  active,
  curtainsOpen,
  onOpen,
}: {
  frame: Frame;
  video: HTMLVideoElement | null;
  active: boolean;
  curtainsOpen: boolean;
  onOpen: () => void;
}) {
  const poster = useTexture("/video/poster.jpg");
  const tex = useMemo(
    () => (video ? new THREE.VideoTexture(video) : null),
    [video],
  );
  useEffect(() => () => tex?.dispose(), [tex]);
  return (
    <>
      <mesh
        position={frame.position}
        rotation={frame.rotation}
        onClick={(e) => {
          if (!active) return;
          e.stopPropagation();
          if (e.delta < 7) onOpen();
        }}
      >
        <planeGeometry
          args={[Math.min(frame.width, (frame.height * 16) / 9), frame.height]}
        />
        <meshBasicMaterial
          map={curtainsOpen && tex ? tex : poster}
          toneMapped={false}
        />
      </mesh>
      {active && !curtainsOpen && (
        <Html position={[-6.9, 3.75, -82]} center>
          <button className="screen-open" onClick={onOpen}>
            <span>▶</span>Open the curtains<small>A FILM FOR KAVEESHA</small>
          </button>
        </Html>
      )}
    </>
  );
}
function CameraRig({
  room,
  input,
  command,
  onArrive,
  onRoom,
  reduced,
}: {
  room: number;
  input: RefObject<Input>;
  command: Command | null;
  onArrive: () => void;
  onRoom: (i: number) => void;
  reduced: boolean;
}) {
  const { camera, size } = useThree(),
    travel = useRef<{
      curve: THREE.CatmullRomCurve3;
      start: number;
      duration: number;
      fromYaw: number;
      toYaw: number;
      fromPitch: number;
      toPitch: number;
    } | null>(null),
    lastRoom = useRef(-1),
    started = useRef(false);
  useEffect(() => {
    if (!started.current) {
      camera.position.set(0, 3.4, 24);
      started.current = true;
    }
  }, [camera]);
  useEffect(() => {
    if (!command) return;
    const p = camera.position.clone(),
      dest = new THREE.Vector3(...command.position),
      points = [p];
    if (Math.abs(p.z - dest.z) > 7) {
      points.push(new THREE.Vector3(0, 1.7, p.z));
      points.push(new THREE.Vector3(0, 1.7, dest.z));
    }
    points.push(dest);
    const unique = points.filter(
      (v, i) => !i || v.distanceTo(points[i - 1]) > 0.01,
    );
    if (unique.length < 2)
      unique.push(dest.clone().add(new THREE.Vector3(0, 0, 0.001)));
    let targetYaw = 0,
      targetPitch = 0;
    if (command.lookAt) {
      const d = new THREE.Vector3(...command.lookAt).sub(dest);
      targetYaw = Math.atan2(d.x, -d.z);
      targetPitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    }
    let delta = targetYaw - input.current.yaw;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta));
    travel.current = {
      curve: new THREE.CatmullRomCurve3(unique, false, "centripetal"),
      start: performance.now(),
      duration: reduced ? 0.1 : command.duration,
      fromYaw: input.current.yaw,
      toYaw: input.current.yaw + delta,
      fromPitch: input.current.pitch,
      toPitch: targetPitch,
    };
  }, [command, camera, input, reduced]);
  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05);
    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = room === 5 && size.height > size.width ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(35)) * size.height / size.width)) : 65;
      if (Math.abs(camera.fov - fov) > .01) { camera.fov = THREE.MathUtils.damp(camera.fov, fov, 5, dt); camera.updateProjectionMatrix(); }
    }
    const i = input.current,
      t = travel.current;
    if (t) {
      const progress = Math.min(
          1,
          (performance.now() - t.start) / (t.duration * 1000),
        ),
        ease = progress * progress * (3 - 2 * progress);
      camera.position.copy(t.curve.getPoint(ease));
      i.yaw = THREE.MathUtils.lerp(t.fromYaw, t.toYaw, ease);
      i.pitch = THREE.MathUtils.lerp(t.fromPitch, t.toPitch, ease);
      if (progress === 1) {
        travel.current = null;
        lastRoom.current = command?.room ?? 0;
        onArrive();
      }
    } else if (!i.blocked) {
      i.yaw += i.turn * dt * 1.2;
      if (i.forward || i.strafe) {
        const speed = dt * 2.8,
          dx =
            (Math.sin(i.yaw) * i.forward + Math.cos(i.yaw) * i.strafe) * speed,
          dz =
            (-Math.cos(i.yaw) * i.forward + Math.sin(i.yaw) * i.strafe) * speed,
          nx = THREE.MathUtils.clamp(camera.position.x + dx, -6.7, 6.7),
          nz = THREE.MathUtils.clamp(camera.position.z + dz, -105, 24);
        const nearPortal = [8, -8, -24, -40, -56, -72, -92].some(
          (z) => Math.abs(nz - z) < 0.8,
        );
        const furnitureBlocked =
          centers
            .slice(1, 5)
            .some(
              (c) =>
                Math.abs(nz - c[2]) < 1.95 && Math.abs(Math.abs(nx) - 4) < 0.9,
            ) ||
          (nz > -89.3 && nz < -74.7 && nx < -4.1) ||
          ([-4.1, -2.2, 2.2, 4.1].some((x) => Math.abs(nx - x) < 0.9) &&
            [-87, -85, -79, -77].some((z) => Math.abs(nz - z) < 1.05)) ||
          Math.hypot(nx, nz + 103) < 1.12;
        if ((!nearPortal || Math.abs(nx) < 2.05) && !furnitureBlocked) {
          camera.position.x = nx;
          camera.position.z = nz;
        }
        camera.position.y =
          1.7 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 8) * 0.025);
        const r =
          camera.position.z > 8
            ? -1
            : centers.reduce(
                (best, c, n) =>
                  Math.abs(c[2] - camera.position.z) <
                  Math.abs(centers[best][2] - camera.position.z)
                    ? n
                    : best,
                0,
              );
        if (r >= 0 && r !== lastRoom.current) {
          lastRoom.current = r;
          onRoom(r);
        }
      }
    }
    camera.rotation.set(i.pitch, -i.yaw, 0, "YXZ");
  });
  return null;
}
export default function Walkthrough({
  layout,
  frames,
  input,
  command,
  room,
  entered,
  traveling,
  playing,
  curtainsOpen,
  onScreen,
  video,
  keys,
  revealed,
  reduced,
  onPhoto,
  onCollect,
  onReveal,
  onNext,
  onArrive,
  onRoom,
  onError,
}: {
  layout: Layout;
  frames: Frame[];
  input: RefObject<Input>;
  command: Command | null;
  room: number;
  entered: boolean;
  traveling: boolean;
  playing: boolean;
  curtainsOpen: boolean;
  onScreen: () => void;
  video: HTMLVideoElement | null;
  keys: number[];
  revealed: boolean;
  reduced: boolean;
  onPhoto: (p: Photo, f: Frame) => void;
  onCollect: () => void;
  onReveal: () => void;
  onNext: () => void;
  onArrive: () => void;
  onRoom: (i: number) => void;
  onError: () => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 3.4, 24], fov: 65, near: 0.05, far: 180 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
        gl.domElement.addEventListener("webglcontextlost", onError);
      }}
    >
      <color attach="background" args={["#121715"]} />
      <fog attach="fog" args={["#18201b", 55, 150]} />
      <ambientLight intensity={0.75} />
      <hemisphereLight args={["#fff2da", "#34342b", 1.2]} />
      <directionalLight position={[10, 15, 10]} intensity={2} color="#ffe4bb" />
      {centers.map((c, i) => (
        <pointLight
          key={i}
          position={[0, 5.8, c[2]]}
          intensity={130}
          distance={18}
          decay={2}
          color="#ffdda4"
        />
      ))}
      <Suspense
        fallback={
          <Html center>
            <span className="object-label">LIGHTING THE MUSEUM…</span>
          </Html>
        }
      >
        <Building entered={entered} curtainsOpen={curtainsOpen} />
        {frames
          .filter((f) => f.photo)
          .map((f) => (
            <Photograph
              key={f.id + "-" + f.photo?.id}
              frame={f}
              onSelect={onPhoto}
            />
          ))}
        {frames.filter(f => f.future).map(f => <FutureFrame key={f.id} frame={f} />)}
        <Screen
          frame={layout.screen}
          video={video}
          active={entered && room === 5 && !traveling}
          curtainsOpen={curtainsOpen}
          onOpen={onScreen}
        />
        {room >= 1 && room <= 4 && !keys.includes(room) && (
          <Keepsake
            position={[0, 1.7, centers[room][2] - 3]}
            onClick={onCollect}
          />
        )}{" "}
        {room === 6 && !revealed && (
          <Keepsake position={[0, 1.7, -103]} onClick={onReveal} />
        )}{" "}
        {entered && room < 6 && (
          <Html position={[0, 0.3, centers[Math.max(0, room)][2] - 6]} center>
            <button
              className="floor-next"
              onClick={onNext}
              aria-label="Walk to the next room"
            >
              ↑
            </button>
          </Html>
        )}
        <Sparkles
          count={reduced ? 0 : 60}
          size={1.8}
          speed={0.15}
          opacity={0.45}
          scale={[14, 6, 16]}
          position={[0, 3, centers[Math.max(0, room)][2]]}
          color="#ffe8b5"
        />
        <CameraRig
          room={room}
          input={input}
          command={command}
          reduced={reduced}
          onArrive={onArrive}
          onRoom={onRoom}
        />
      </Suspense>
    </Canvas>
  );
}
