import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { Heart, Unlock, X } from "lucide-react";

class LockBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function Sculpture({
  unlocked,
  reduced,
}: {
  unlocked: boolean;
  reduced: boolean;
}) {
  const lock = useRef<THREE.Group>(null),
    shackle = useRef<THREE.Group>(null);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.35, 0),
    new THREE.Vector3(-0.56, 1.02, 0),
    new THREE.Vector3(-0.4, 1.52, 0),
    new THREE.Vector3(0, 1.67, 0),
    new THREE.Vector3(0.4, 1.52, 0),
    new THREE.Vector3(0.56, 1.02, 0),
    new THREE.Vector3(0.56, 0.35, 0),
  ]);
  useFrame(({ clock }, dt) => {
    if (!lock.current || !shackle.current) return;
    lock.current.rotation.y = THREE.MathUtils.damp(
      lock.current.rotation.y,
      unlocked
        ? -0.45
        : reduced
          ? 0.12
          : Math.sin(clock.elapsedTime * 0.7) * 0.18,
      3,
      dt,
    );
    lock.current.position.y = reduced
      ? 0
      : Math.sin(clock.elapsedTime * 1.2) * 0.04;
    shackle.current.position.y = THREE.MathUtils.damp(
      shackle.current.position.y,
      unlocked ? 0.43 : 0,
      5,
      dt,
    );
    shackle.current.rotation.y = THREE.MathUtils.damp(
      shackle.current.rotation.y,
      unlocked ? -1.05 : 0,
      3,
      dt,
    );
  });
  return (
    <group ref={lock} rotation={[0.08, 0.12, -0.06]}>
      <group ref={shackle}>
        <mesh>
          <tubeGeometry args={[curve, 64, 0.115, 16, false]} />
          <meshStandardMaterial
            color="#f6d691"
            metalness={0.72}
            roughness={0.2}
          />
        </mesh>
      </group>
      <RoundedBox
        args={[1.65, 1.28, 0.55]}
        radius={0.15}
        smoothness={5}
        position={[0, -0.04, 0]}
      >
        <meshStandardMaterial
          color="#c99540"
          metalness={0.65}
          roughness={0.27}
        />
      </RoundedBox>
      <RoundedBox
        args={[1.48, 1.1, 0.055]}
        radius={0.12}
        position={[0, -0.04, 0.295]}
      >
        <meshStandardMaterial
          color="#f0cf88"
          metalness={0.5}
          roughness={0.32}
        />
      </RoundedBox>
      <mesh position={[0, 0.1, 0.33]}>
        <circleGeometry args={[0.105, 32]} />
        <meshBasicMaterial color="#463017" />
      </mesh>
      <mesh position={[0, -0.05, 0.33]}>
        <planeGeometry args={[0.085, 0.22]} />
        <meshBasicMaterial color="#463017" />
      </mesh>
      <Sparkles
        count={reduced ? 0 : unlocked ? 60 : 20}
        scale={[3, 3, 2]}
        size={unlocked ? 4 : 2}
        speed={0.5}
        color="#ffdc9f"
      />
    </group>
  );
}
export default function DateLock({
  webgl,
  reduced,
  onEnter,
  onClose,
}: {
  webgl: boolean;
  reduced: boolean;
  onEnter: () => void;
  onClose: () => void;
}) {
  const [date, setDate] = useState({ year: "", month: "", day: "" });
  const [error, setError] = useState(false),
    [unlocked, setUnlocked] = useState(false);
  const box = useRef<HTMLDivElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    box.current?.querySelector<HTMLInputElement>("input")?.focus();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      previous?.focus();
    };
  }, []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlocked) return;
    if (
      date.year === "2022" &&
      Number(date.month) === 10 &&
      Number(date.day) === 28
    ) {
      setError(false);
      setUnlocked(true);
      navigator.vibrate?.([25, 70, 40]);
      timer.current = setTimeout(onEnter, reduced ? 400 : 2200);
    } else setError(true);
  };
  const fallback = (
    <div className="css-lock" aria-hidden="true">
      <div className="css-shackle" />
      <div className="css-lock-body">
        <span>JK</span>
        <i />
      </div>
    </div>
  );
  return (
    <div
      className={`date-gate ${unlocked ? "unlocked" : ""} ${error ? "incorrect" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="date-lock-title"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !unlocked) {
          e.stopPropagation();
          onClose();
        }
        if (e.key === "Tab") {
          const els = box.current?.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input:not(:disabled)",
          );
          if (!els?.length) return;
          const first = els[0],
            last = els[els.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }}
    >
      <div className="date-gate-glow" />
      <button
        className="date-gate-close"
        aria-label="Back to the entrance"
        onClick={onClose}
        disabled={unlocked}
      >
        <X size={20} />
      </button>
      <div className="date-gate-content">
        <span className="mini-label">
          JANIDU & KAVEESHA · A WORLD ONLY WE KNOW
        </span>
        <div className="lock-art" aria-hidden="true">
          {webgl ? (
            <LockBoundary fallback={fallback}>
              <Suspense fallback={fallback}>
                <Canvas
                  camera={{ position: [0, 0.5, 5.5], fov: 40 }}
                  dpr={[1, 1.5]}
                  gl={{ alpha: true, antialias: true }}
                >
                  <ambientLight intensity={1.4} />
                  <directionalLight
                    position={[3, 4, 5]}
                    intensity={4}
                    color="#fff1cd"
                  />
                  <pointLight
                    position={[-3, 1, 2]}
                    intensity={30}
                    color="#cfb078"
                  />
                  <Sculpture unlocked={unlocked} reduced={reduced} />
                </Canvas>
              </Suspense>
            </LockBoundary>
          ) : (
            fallback
          )}
        </div>
        <h2 id="date-lock-title">
          {unlocked
            ? "You have always been the key."
            : "Every love has a beginning."}
        </h2>
        <p>
          {unlocked
            ? "Our doors are opening for you, Kaveesha."
            : "Enter the date our story began to unlock our museum."}
        </p>
        <form onSubmit={submit}>
          <div className="date-fields">
            {(
              [
                ["year", "YYYY", 4],
                ["month", "MM", 2],
                ["day", "DD", 2],
              ] as const
            ).map(([key, placeholder, max]) => (
              <label key={key}>
                <span>{key}</span>
                <input
                  aria-label={
                    key === "year" ? "Year" : key === "month" ? "Month" : "Day"
                  }
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={placeholder}
                  maxLength={max}
                  value={date[key]}
                  disabled={unlocked}
                  required
                  aria-invalid={error}
                  aria-describedby={error ? "date-lock-error" : undefined}
                  onChange={(e) => {
                    const value = e.target.value
                      .replace(/\D/g, "")
                      .slice(0, max);
                    setDate((d) => ({ ...d, [key]: value }));
                    setError(false);
                  }}
                />
              </label>
            ))}
          </div>
          <div className="date-feedback" role="status" aria-live="polite">
            {error ? (
              <span id="date-lock-error">
                Think back to that October day at Sasip. Try again, my love.
              </span>
            ) : unlocked ? (
              <span>
                <Heart size={14} /> One date. A lifetime of us.
              </span>
            ) : (
              <span>අපේ කතාව පටන් ගත්ත දවස මතකද?</span>
            )}
          </div>
          <button
            className="gold-button date-submit"
            type="submit"
            disabled={unlocked}
          >
            {unlocked ? (
              <>
                <Heart size={16} /> Unlocked
              </>
            ) : (
              <>
                <Unlock size={16} /> Unlock our story
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
