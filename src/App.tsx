import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  Suspense,
  lazy,
} from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Heart,
  Play,
  Pause,
  X,
  Mic,
  Expand,
  Minimize,
  Map,
  Image as ImageIcon,
  BookOpen,
  Settings2,
  HelpCircle,
  Check,
  Copy,
  Download,
  RotateCcw,
  Compass,
  Sparkles,
} from "lucide-react";
import { photos, chapters, special, future, type Photo } from "./content";
import { futureExhibits, futurePhotos, futureGroup, futureMemory } from "./futureExhibits";
import { loadVoice } from "./storage";
import { personalVoiceFile } from "./config";
import PanoramaView, { type Hotspot } from "./experience/PanoramaView";
import VoiceRecorder from "./experience/VoiceRecorder";
import {
  centers,
  roomIds,
  roomNames,
  roomYears,
  type Layout,
  type Input,
  type Frame,
  type Command,
  type Vec3,
} from "./experience/types";
import "./style.css";
import Lightfall from "./components/Lightfall";
const DateLock = lazy(() => import("./experience/DateLock"));
const Walkthrough = lazy(() => import("./experience/Walkthrough"));
const read = <T,>(k: string, f: T): T => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") ?? f;
  } catch {
    return f;
  }
};
const byGroup = (g: string) => g === futureGroup ? futurePhotos : photos.filter((p) => p.group === g);
function supportsGL() {
  try {
    const c = document.createElement("canvas"),
      gl = c.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
const glAvailable = supportsGL();
class SceneBoundary extends React.Component<
  { children: React.ReactNode; onError: () => void },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
type Panel =
  | "map"
  | "story"
  | "album"
  | "memory"
  | "future"
  | "help"
  | "settings"
  | "voice"
  | null;
export default function App({ onReady }: { onReady?: () => void }) {
  const [layout, setLayout] = useState<Layout | null>(null),
    [loadError, setLoadError] = useState(false),
    [entered, setEntered] = useState(false),
    [dateGate, setDateGate] = useState(false),
    [futureMinimized, setFutureMinimized] = useState(false),
    [welcomeMinimized, setWelcomeMinimized] = useState(() => read("museum-welcome-minimized", false)),
    [curtainsOpen, setCurtainsOpen] = useState(false),
    [room, setRoom] = useState(0),
    [live, setLive] = useState(glAvailable),
    [reduced, setReduced] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [command, setCommand] = useState<Command | null>(null),
    [traveling, setTraveling] = useState(false),
    [title, setTitle] = useState(false),
    [panel, setPanel] = useState<Panel>(null),
    [lang, setLang] = useState<"en" | "si">("en"),
    [sound, setSound] = useState(false),
    [keys, setKeys] = useState<number[]>(() => read("museum-v2-keys", [])),
    [visits, setVisits] = useState<number[]>(() =>
      read("museum-v2-visits", []),
    ),
    [surprise, setSurprise] = useState<number | null>(null),
    [page, setPage] = useState(0),
    [selected, setSelected] = useState<Photo | null>(null),
    [albumGroup, setAlbumGroup] = useState("2022-2023"),
    [playing, setPlaying] = useState(false),
    [showPlayer, setShowPlayer] = useState(false),
    [revealed, setRevealed] = useState(false),
    [voice, setVoice] = useState(personalVoiceFile),
    [voiceMime, setVoiceMime] = useState("audio/webm"),
    [toast, setToast] = useState(""),
    [reply, setReply] = useState(() => read("museum-reply", "")),
    [fullscreen, setFullscreen] = useState(false),
    [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const root = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDivElement>(null),
    audio = useRef<HTMLAudioElement>(null),
    input = useRef<Input>({
      yaw: 0,
      pitch: 0,
      forward: 0,
      strafe: 0,
      turn: 0,
      blocked: false,
    }),
    drag = useRef<{ x: number; y: number; distance: number } | null>(null),
    timers = useRef<ReturnType<typeof setTimeout>[]>([]),
    voiceObject = useRef("");
  useEffect(() => {
    if (layout || loadError) onReady?.();
  }, [layout, loadError, onReady]);
  const schedule = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => {
    fetch("/gallery-layout.json")
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setLayout)
      .catch(() => setLoadError(true));
    loadVoice()
      .then((b) => {
        if (b) {
          voiceObject.current = URL.createObjectURL(b);
          setVoice(voiceObject.current);
          setVoiceMime(b.type);
        }
      })
      .catch(() => {});
    return () => {
      timers.current.forEach(clearTimeout);
      if (voiceObject.current) URL.revokeObjectURL(voiceObject.current);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("museum-welcome-minimized", JSON.stringify(welcomeMinimized));
    } catch {}
  }, [welcomeMinimized]);
  useEffect(() => {
    try {
      localStorage.setItem("museum-v2-keys", JSON.stringify(keys));
      localStorage.setItem("museum-v2-visits", JSON.stringify(visits));
    } catch {}
  }, [keys, visits]);
  useEffect(() => {
    const a = audio.current;
    if (a) {
      a.volume = 0.22;
      if (sound && !playing) a.play().catch(() => setSound(false));
      else a.pause();
    }
  }, [sound, playing]);
  useEffect(() => {
    input.current.blocked =
      !!panel || traveling || surprise !== null || showPlayer || !entered;
    if (input.current.blocked) {
      input.current.forward = 0;
      input.current.strafe = 0;
      input.current.turn = 0;
    }
  }, [panel, traveling, surprise, showPlayer, entered]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const handler = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanel(null);
        setSurprise(null);
        setShowPlayer(false);
        videoEl?.pause();
        return;
      }
      if ((e.target as HTMLElement).matches("input,textarea,select")) {
        return;
      }
      if (input.current.blocked) return;
      const k = e.key.toLowerCase();
      if (
        [
          "w",
          "s",
          "a",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
        ].includes(k)
      )
        e.preventDefault();
      if (k === "w" || k === "arrowup") input.current.forward = 1;
      if (k === "s" || k === "arrowdown") input.current.forward = -1;
      if (k === "a") input.current.strafe = -1;
      if (k === "d") input.current.strafe = 1;
      if (k === "arrowleft") input.current.turn = -1;
      if (k === "arrowright") input.current.turn = 1;
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["w", "s", "arrowup", "arrowdown"].includes(k))
        input.current.forward = 0;
      if (["a", "d"].includes(k)) input.current.strafe = 0;
      if (["arrowleft", "arrowright"].includes(k)) input.current.turn = 0;
    };
    const blur = () => {
      input.current.forward = input.current.strafe = input.current.turn = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [videoEl]);
  useEffect(() => {
    if (!panel && !showPlayer && surprise === null) return;
    const previous = document.activeElement as HTMLElement;
    const t = setTimeout(
      () =>
        dialog.current
          ?.querySelector<HTMLElement>("button,a,input,textarea")
          ?.focus(),
      50,
    );
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const els = dialog.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]),a[href],input,textarea,audio[controls],video[controls]",
      );
      if (!els?.length) return;
      const f = els[0],
        l = els[els.length - 1];
      if (e.shiftKey && document.activeElement === f) {
        e.preventDefault();
        l.focus();
      } else if (!e.shiftKey && document.activeElement === l) {
        e.preventDefault();
        f.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", trap);
      previous?.focus();
    };
  }, [panel, showPlayer, surprise]);
  const frames = useMemo(() => {
    if (!layout) return [];
    const result: Frame[] = [];
    layout.rooms.forEach((r) => {
      const index = roomIds.indexOf(r.id) - 1;
      if (index >= 0 && index < 4) {
        const list = byGroup(chapters[index].group);
        const curated = r.frames
          .map((f) => list.find((p) => p.src === f.photoSrc))
          .filter((p): p is Photo => !!p);
        const ordered = [
          ...curated,
          ...list.filter((p) => !curated.some((c) => c.id === p.id)),
        ];
        r.frames.forEach((f, i) =>
          result.push({
            ...f,
            photo: ordered[i + (room === index + 1 ? page * 6 : 0)],
          }),
        );
      } else if (r.id === "future") {
        r.frames.forEach(f => result.push({ ...f, photo: futurePhotos.find(p => p.src === f.photoSrc) }));
      } else if (r.id === "hall") {
        r.frames.forEach((f) =>
          result.push({
            ...f,
            photo: photos.find((p) => p.src === f.photoSrc),
          }),
        );
      }
    });
    if (revealed && layout.finalFrame)
      result.push({
        ...layout.finalFrame,
        id: "future-photo",
        photo: byGroup("my degree day")[0],
      });
    return result;
  }, [layout, page, room, revealed]);
  const currentFrames = frames.filter((f) =>
    layout?.rooms
      .find((r) => r.id === roomIds[room])
      ?.frames.some((x) => x.id === f.id),
  );
  const arrive = () => {
    setTraveling(false);
    setTitle(true);
    schedule(() => setTitle(false), 2800);
  };
  const markVisit = (n: number) => {
    setVisits((v) => (v.includes(n) ? v : [...v, n]));
  };
  const visit = (n: number) => {
    if (!layout) return;
    n = Math.max(0, Math.min(6, n));
    setPanel(null);
    setSurprise(null);
    setShowPlayer(false);
    setTitle(false);
    setEntered(true);
    setRoom(n);
    setPage(0);
    markVisit(n);
    setTraveling(true);
    setPlaying(false);
    setCurtainsOpen(false);
    videoEl?.pause();
    const target =
      n === 5
        ? layout.screen.position
        : n >= 1 && n <= 4
          ? ([-4, 2.3, centers[n][2] - 6] as Vec3)
          : undefined;
    setCommand({
      id: Date.now(),
      room: n,
      position: centers[n],
      lookAt: target,
      duration: entered ? Math.min(6, 2.3 + Math.abs(n - room) * 1.1) : 5,
    });
    if (!live) {
      schedule(
        () => {
          input.current.yaw = target
            ? Math.atan2(target[0], -(target[2] - centers[n][2]))
            : 0;
          input.current.pitch = target ? 0.1 : 0;
          arrive();
        },
        reduced ? 100 : 1400,
      );
    }
  };
  const onRoom = (n: number) => {
    setRoom(n);
    setPage(0);
    markVisit(n);
  };
  const next = () => visit(Math.min(6, room + 1));
  const openPhoto = (p: Photo, f?: Frame) => {
    if (drag.current && drag.current.distance > 8) return;
    setSelected(p);
    setAlbumGroup(p.group);
    setPanel("memory");
    if (f && live) {
      const normal: [number, number, number] = [
        Math.sin(f.rotation[1]),
        0,
        Math.cos(f.rotation[1]),
      ];
      setCommand({
        id: Date.now(),
        room,
        position: [
          f.position[0] + normal[0] * 2.6,
          1.7,
          f.position[2] + normal[2] * 2.6,
        ],
        lookAt: f.position,
        duration: reduced ? 0.1 : 1.4,
      });
    }
  };
  const collect = () => {
    if (room < 1 || room > 4 || keys.includes(room)) return;
    setKeys((k) => [...k, room]);
    setSurprise(room);
    navigator.vibrate?.([30, 50, 30]);
  };
  const reveal = () => {
    setRevealed(true);
    setSurprise(6);
  };
  const play = () => {
    setCurtainsOpen(true);
    setSound(false);
    videoEl?.play().catch(() => setShowPlayer(true));
  };
  const fallback = () => {
    setLive(false);
    setTraveling(false);
    setToast("Continuing in the rendered 360° museum.");
  };
  const hotspots: Hotspot[] = [
    ...currentFrames.filter(f => !f.future).map((f) => ({
      id: f.id,
      position: f.position,
      kind: "photo" as const,
      label: "Look closer",
    })),
    ...(room < 6
      ? [
          {
            id: "next",
            position: [0, 0.35, centers[room][2] - 6] as Vec3,
            kind: "door" as const,
            label: "Next room",
          },
        ]
      : []),
    ...(room >= 1 && room <= 4 && !keys.includes(room)
      ? [
          {
            id: "heart",
            position: [0, 1.35, centers[room][2] - 3] as Vec3,
            kind: "heart" as const,
            label: "A surprise for you",
          },
        ]
      : []),
    ...(room === 5 && !curtainsOpen
      ? [
          {
            id: "screen",
            position: [-7.0, 3.75, -82] as Vec3,
            kind: "screen" as const,
            label: curtainsOpen ? "Play our film" : "Open the curtains",
          },
        ]
      : []),
    ...(room === 6
      ? [
          {
            id: "future",
            position: [0, 2, -104] as Vec3,
            kind: "heart" as const,
            label: "Our next chapter",
          },
        ]
      : []),
  ];
  const action = (id: string) => {
    if (id === "screen") play();
    else if (id === "next") next();
    else if (id === "heart") collect();
    else if (id === "future") reveal();
    else {
      const f = currentFrames.find((f) => f.id === id);
      if (f?.photo) openPhoto(f.photo, f);
    }
  };
  const pointerDown = (e: React.PointerEvent) => {
    if (
      (e.target as HTMLElement).closest("button,a,input") ||
      input.current.blocked
    )
      return;
    drag.current = { x: e.clientX, y: e.clientY, distance: 0 };
    if (!live) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pointerMove = (e: React.PointerEvent) => {
    if (!drag.current || input.current.blocked) return;
    const dx = e.clientX - drag.current.x,
      dy = e.clientY - drag.current.y;
    drag.current.distance += Math.abs(dx) + Math.abs(dy);
    input.current.yaw -= dx * 0.004;
    input.current.pitch = Math.max(
      -1.25,
      Math.min(1.25, input.current.pitch + dy * 0.0035),
    );
    drag.current.x = e.clientX;
    drag.current.y = e.clientY;
  };
  const pointerUp = () => {
    schedule(() => {
      drag.current = null;
    }, 70);
  };
  const turn = (n: number) => {
    input.current.turn = n;
  };
  const langButtons = (
    <div className="language-switch">
      <button
        className={lang === "en" ? "active" : ""}
        onClick={() => setLang("en")}
      >
        English
      </button>
      <button
        className={lang === "si" ? "active" : ""}
        onClick={() => setLang("si")}
      >
        සිංහල
      </button>
    </div>
  );
  const photoList = byGroup(albumGroup),
    photoIndex = photoList.findIndex((p) => p.id === selected?.id),
    memory = selected
      ? futureMemory(selected.id) || special.find((s) => s.group === selected.group)
      : undefined;
  const controls = (direction: number) => ({
    onPointerDown: () => turn(direction),
    onPointerUp: () => turn(0),
    onPointerLeave: () => turn(0),
  });
  const close = () => setPanel(null);
  const album = () => {
    setAlbumGroup(
      room === 6 ? futureGroup : room >= 1 && room <= 4 ? chapters[room - 1].group : "1st date",
    );
    setPanel("album");
  };
  return (
    <div
      className={`museum-app ${entered ? "inside" : "outside"} ${traveling ? "travelling" : ""} ${reduced ? "reduced" : ""} ${room === 5 && entered ? "cinema-room" : ""}`}
      ref={root}
    >
      <audio
        ref={audio}
        src="/audio/our-four-seasons.m4a"
        loop
        preload="none"
      />
      <div
        className="world"
        ref={stage}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
        aria-label="360 degree museum. Drag to look around."
      >
        {!entered ? (
          <>
            <div className="exterior">
              <img
                src="/panoramas/exterior.jpg"
                alt="The illuminated entrance to our private museum"
              />
            </div>
            {/* Gold Lightfall illuminates ONLY the background sky.
                The transparent foreground copy below shields the museum from streaks. */}
            <div className="arrival-lightfall" aria-hidden="true">
              <Lightfall
                colors={["#d8b879"]}
                backgroundColor="#d8b879"
                speed={0.3}
                streakCount={2}
                streakWidth={0.8}
                twinkle={0.3}
                backgroundGlow={0.035}
                headGlow={0.6}
                bloom={0.24}
                mouseInteraction={!reduced}
                holdToWarp={!reduced}
                intro={!reduced}
                paused={reduced}
                streakLength={1}
                density={0.6}
                glow={0.78}
                depth={0.5}
                zoom={3}
                mouseStrength={0.4}
                mouseRadius={0.45}
                lens={0.5}
                fade={0}
                lightMode={false}
              />
            </div>
            <img
              className="exterior-foreground"
              src="/panoramas/exterior-foreground.webp"
              alt=""
              aria-hidden="true"
            />
          </>
        ) : layout ? (
          live ? (
            <SceneBoundary onError={fallback}>
              <Suspense
                fallback={
                  <div className="world-loading">Opening the museum doors…</div>
                }
              >
                <Walkthrough
                  layout={layout}
                  frames={frames}
                  input={input}
                  command={command}
                  room={room}
                  entered={entered}
                  traveling={traveling}
                  playing={playing}
                  curtainsOpen={curtainsOpen}
                  onScreen={play}
                  video={videoEl}
                  keys={keys}
                  revealed={revealed}
                  reduced={reduced}
                  onPhoto={openPhoto}
                  onCollect={collect}
                  onReveal={reveal}
                  onNext={next}
                  onArrive={arrive}
                  onRoom={onRoom}
                  onError={fallback}
                />
              </Suspense>
            </SceneBoundary>
          ) : (
            <PanoramaView
              src={
                layout.panoramas[roomIds[room]] ||
                `/panoramas/${roomIds[room]}.jpg`
              }
              input={input}
              cinema={
                room === 5
                  ? { open: curtainsOpen, reduced, video: videoEl }
                  : undefined
              }
              camera={
                layout.rooms.find((r) => r.id === roomIds[room])?.center ||
                centers[room]
              }
              futureFrames={room === 6 ? currentFrames : undefined}
              hotspots={hotspots}
              onAction={action}
            />
          )
        ) : (
          <div className="world-loading">
            {loadError
              ? "The museum could not load. Please refresh to try again."
              : "Preparing your private visit…"}
          </div>
        )}
      </div>
      <div className="world-vignette" />
      <header className="tour-header" inert={dateGate}>
        <button
          className="identity"
          onClick={() => (entered ? setPanel("map") : null)}
          aria-label="The Museum of Us, open museum map"
        >
          <span className="logo-mark">
            J<span>K</span>
          </span>
          <span>
            THE MUSEUM OF US<small>PRIVATE ANNIVERSARY EXHIBITION</small>
            <small className="identity-couple">OF JANIDU & KAVEESHA</small>
          </span>
        </button>
        <span className="top-middle">
          28 OCTOBER 2026 <i /> CHAPTER IV
        </span>
        <div className="top-controls">
          <button
            className="sound-control"
            onClick={() => setSound(!sound)}
            aria-label={sound ? "Mute music" : "Play music"}
          >
            {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            <span>SOUND {sound ? "ON" : "OFF"}</span>
          </button>
          <button
            className="round-control"
            aria-label="Experience settings"
            onClick={() => setPanel("settings")}
          >
            <Settings2 size={18} />
          </button>
          <button
            className="round-control full-control"
            aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen();
              else
                root.current
                  ?.requestFullscreen()
                  .catch(() =>
                    setToast("Full screen is unavailable in this browser."),
                  );
            }}
          >
            {fullscreen ? <Minimize size={17} /> : <Expand size={17} />}
          </button>
        </div>
      </header>
      {!entered ? (
        <main className="arrival-screen" inert={dateGate}>
          <div className="arrival-copy">
            <div className="arrival-label">
              <span /> ADMISSION FOR ONE · FOREVER FOR TWO
            </div>
            <h1>
              The Museum
              <br />
              of <em>Us.</em>
            </h1>
            <span className="arrival-couple">
              Janidu <i>&</i> Kaveesha
            </span>
            <p>
              Four years, carefully kept.
              <br />A whole world built around you.
            </p>
            <button
              className="enter-button"
              disabled={!layout}
              onClick={() => setDateGate(true)}
            >
              <span>
                {layout
                  ? "Enter our museum"
                  : loadError
                    ? "Please refresh to retry"
                    : "Preparing your visit…"}
                <small>YOUR PRIVATE EXPERIENCE AWAITS</small>
              </span>
              <span className="enter-arrow">
                <ArrowRight size={23} />
              </span>
            </button>
          </div>
          <div className="arrival-caption">
            <span>EST. 28 OCTOBER 2022</span>
            <p>
              Every room is a reason
              <br />I would choose you again.
            </p>
          </div>
          <div className="arrival-bottom">
            <span>FOUR GALLERIES. ONE LOVE STORY.</span>
            <span>
              <Compass size={15} />{" "}
              {glAvailable
                ? "AN IMMERSIVE 3D WALKTHROUGH"
                : "A 360° MUSEUM EXPERIENCE"}
            </span>
            <button onClick={() => setPanel("help")}>
              Before your visit <ArrowRight size={14} />
            </button>
          </div>
        </main>
      ) : (
        <>
          <div className="room-marker">
            <span className="room-line" />
            <div>
              <span>
                {roomYears[room]} <b> / {room === 6 ? "∞" : `0${room}`}</b>
              </span>
              <h2>{roomNames[room]}</h2>
            </div>
          </div>
          <aside className="right-rail" aria-label="Museum tools">
            <button
              onClick={() => setPanel("map")}
              aria-label="Open museum map"
            >
              <Map size={18} />
              <span>Map</span>
            </button>
            <button onClick={album} aria-label="Open all photographs">
              <ImageIcon size={18} />
              <span>Photos</span>
            </button>
            <button
              onClick={() => setPanel(room === 6 ? "future" : "story")}
              aria-label="Read our story"
            >
              <BookOpen size={18} />
              <span>Story</span>
            </button>
            <button
              onClick={() => setPanel("help")}
              aria-label="Walkthrough controls"
            >
              <HelpCircle size={18} />
              <span>Help</span>
            </button>
          </aside>
          {room === 0 && !traveling && (
            welcomeMinimized ? (
              <button
                className="hall-note-restore"
                onClick={() => setWelcomeMinimized(false)}
                aria-label="Expand welcome note"
                title="Expand welcome note"
              >
                <Expand size={16} /> <span>Welcome note</span>
              </button>
            ) : (
              <div className="hall-invitation">
                <button
                  className="hall-note-minimize"
                  onClick={() => setWelcomeMinimized(true)}
                  aria-label="Minimize welcome note"
                  title="Minimize welcome note"
                >
                  <Minimize size={16} />
                </button>
                <span className="mini-label">WELCOME, KAVEESHA</span>
                <h2>
                  Take your time.
                  <br />
                  <em>This is all for you.</em>
                </h2>
                <p>
                  Look around. Follow the light.
                  <br />
                  Our story is waiting through the archway.
                </p>
                <button className="small-link" onClick={next}>
                  Begin with our first year <ArrowRight size={16} />
                </button>
              </div>
            )
          )}
          {room === 5 && !traveling && (
            <div className={`cinema-dock ${playing ? "is-playing" : ""}`}>
              <div className="cinema-dock-copy">
                <span className="mini-label">OUR PRIVATE CINEMA</span>
                <h2>If I could choose again.</h2>
                <p>I would still choose you, Kaveesha.</p>
              </div>
              <div className="cinema-dock-actions">
                <button
                  className="gold-button"
                  onClick={() => (playing ? videoEl?.pause() : play())}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                  {playing
                    ? "Pause"
                    : curtainsOpen
                      ? "Play film"
                      : "Start our film"}
                </button>
                <button
                  className="outline-button"
                  aria-label="Open player"
                  onClick={() => setShowPlayer(true)}
                >
                  <Expand size={14} />
                  <span>Open player</span>
                </button>
                {voice && (
                  <button
                    className="outline-button"
                    aria-label="Listen to my voice message"
                    onClick={() => setPanel("voice")}
                  >
                    <Mic size={15} />
                  </button>
                )}
              </div>
            </div>
          )}
          {room === 6 && !traveling && (futureMinimized ? (
            <button className="hall-note-restore future-restore" onClick={() => setFutureMinimized(false)} aria-label="Show future dreams"><Expand size={16}/> Four dreams of us</button>
          ) : (
            <div className="final-invite future-invite">
              <button className="hall-note-minimize" onClick={() => setFutureMinimized(true)} aria-label="Minimize future note"><Minimize size={16}/></button>
              <span className="mini-label">EXHIBIT ∞ · FOUR DREAMS OF US</span>
              <h2>
                We are still
                <br />
                <em>a work of love.</em>
              </h2>
              <p className="future-hint">Two dreams on each side. A lifetime still to write.</p>
              <div className="future-exhibit-links" aria-label="Explore our future portraits">
                {futureExhibits.map((e, i) => <button key={e.id} onClick={() => {
                  const f = currentFrames.find(f => f.id === futurePhotos[i].id);
                  openPhoto(futurePhotos[i], f);
                }}>{String(i + 1).padStart(2, "0")} · {e.title}</button>)}
              </div>
              <button className="gold-button" onClick={reveal}>
                <Heart size={16} />{" "}
                {revealed ? "Read my promise" : "Open our next chapter"}
              </button>
            </div>
          ))}
          <div className="walk-controls">
            <div className="turn-controls">
              <button aria-label="Turn left" {...controls(-1)}>
                <ChevronLeft size={20} />
              </button>
              <Compass size={24} />
              <button aria-label="Turn right" {...controls(1)}>
                <ChevronRight size={20} />
              </button>
            </div>
            <span>DRAG TO LOOK · {live ? "WASD TO WALK" : "360° VIEW"}</span>
            {live && (
              <div className="step-controls">
                <button
                  aria-label="Walk forward"
                  onPointerDown={() => (input.current.forward = 1)}
                  onPointerUp={() => (input.current.forward = 0)}
                  onPointerLeave={() => (input.current.forward = 0)}
                >
                  <ArrowUp size={17} />
                </button>
                <button
                  aria-label="Walk backward"
                  onPointerDown={() => (input.current.forward = -1)}
                  onPointerUp={() => (input.current.forward = 0)}
                  onPointerLeave={() => (input.current.forward = 0)}
                >
                  <ArrowDown size={17} />
                </button>
              </div>
            )}
          </div>
          {room >= 1 && room <= 4 && live && (
            <div className="frame-pages">
              <button
                aria-label="Previous frames"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={!page}
              >
                <ChevronLeft size={15} />
              </button>
              <span>
                FRAMES {page * 6 + 1}–
                {Math.min(
                  (page + 1) * 6,
                  byGroup(chapters[room - 1].group).length,
                )}
              </span>
              <button
                aria-label="Next frames"
                onClick={() =>
                  setPage((p) =>
                    (p + 1) * 6 < byGroup(chapters[room - 1].group).length
                      ? p + 1
                      : 0,
                  )
                }
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}
          <div className="tour-bottom">
            <button
              className="back-room"
              aria-label="Previous room"
              disabled={room === 0 || traveling}
              onClick={() => visit(room - 1)}
            >
              <ArrowLeft size={18} />
            </button>
            <nav
              className="journey-track"
              aria-label="Journey through the museum"
            >
              {roomIds.map((id, i) => (
                <button
                  key={id}
                  aria-label={`Visit ${roomNames[i]}`}
                  className={`${room === i ? "current" : ""} ${visits.includes(i) ? "visited" : ""}`}
                  onClick={() => visit(i)}
                  disabled={traveling}
                >
                  <span>{i === 0 ? "00" : i === 6 ? "∞" : `0${i}`}</span>
                  <small>{roomYears[i]}</small>
                </button>
              ))}
            </nav>
            <button
              className="next-room"
              aria-label={
                room < 6 ? "Walk to next room" : "Read the final letter"
              }
              onClick={room < 6 ? next : () => setPanel("future")}
              disabled={traveling}
            >
              <span>{room < 6 ? "Walk to next room" : "A letter for you"}</span>
              <ArrowRight size={19} />
            </button>
          </div>
          <button className="passport" onClick={() => setPanel("map")}>
            <Heart size={13} fill={keys.length ? "currentColor" : "none"} />
            <span>{keys.length} / 4 LITTLE DISCOVERIES</span>
          </button>
        </>
      )}
      {traveling && (
        <div className={`travel-overlay ${live ? "live" : ""}`}>
          <div className="travel-iris" />
          <div>
            <span className="mini-label">
              {room === 0 ? "THE DOORS ARE OPENING" : "FOLLOWING OUR STORY"}
            </span>
            <h2>{roomNames[room]}</h2>
            <span className="travel-line" />
          </div>
        </div>
      )}
      {title && !traveling && (
        <div className="chapter-reveal">
          <span>{roomYears[room]}</span>
          <h2>{roomNames[room]}</h2>
        </div>
      )}
      {surprise !== null && (
        <div
          className="surprise-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="A surprise for you"
          ref={dialog}
        >
          <button
            className="close-panel"
            aria-label="Close surprise"
            onClick={() => setSurprise(null)}
          >
            <X />
          </button>
          <div className="surprise-rays" />
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              className="spark-burst"
              style={
                {
                  "--angle": `${i * 15}deg`,
                  "--delay": `${(i % 5) * 0.07}s`,
                } as React.CSSProperties
              }
            />
          ))}
          <span className="mini-label">
            {surprise === 6
              ? "HAPPY FOUR YEARS, MY LOVE"
              : `A LITTLE DISCOVERY · 0${surprise} OF 04`}
          </span>
          <div className="surprise-photo">
            <img
              src={
                byGroup(special[surprise === 6 ? 5 : surprise - 1].group)[0].src
              }
              alt="A special memory of us"
            />
          </div>
          <h2>
            {surprise === 6
              ? "My favourite future is with you."
              : [
                  "A little courage. A whole new world.",
                  "You make the ordinary beautiful.",
                  "Even after the difficult days.",
                  "Still you. Always you.",
                ][surprise - 1]}
          </h2>
          <p>
            {surprise === 6
              ? "This is not the last room of our story. Only the first room of everything still to come."
              : keys.length === 4
                ? "All four pieces of our story are yours. Your private cinema is waiting."
                : "Somewhere in every year, I find another reason to love you."}
          </p>
          <button
            className="gold-button"
            onClick={() => {
              setSurprise(null);
              if (surprise === 6) setPanel("future");
            }}
          >
            {surprise === 6 ? "Read my letter" : "Keep exploring"}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {panel && (
        <div className={`panel-backdrop panel-${panel}`} onClick={close}>
          <div
            className="panel-shell"
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label={
              {
                map: "Museum map",
                story: "Our story",
                album: "Photo collection",
                memory: "Memory photograph",
                future: "Our future letter",
                help: "Walkthrough guide",
                settings: "Experience settings",
                voice: "Personal voice recorder",
              }[panel]
            }
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-panel"
              onClick={close}
              aria-label="Close panel"
            >
              <X size={21} />
            </button>
            {panel === "map" && (
              <>
                <span className="mini-label">YOUR PRIVATE MUSEUM</span>
                <h2>A map of us.</h2>
                <p>Seven rooms. Four years. Everything that brought us here.</p>
                <div className="museum-map">
                  {roomIds.map((id, i) => (
                    <button
                      key={id}
                      className={`${i === room ? "here" : ""} ${visits.includes(i) ? "seen" : ""}`}
                      onClick={() => visit(i)}
                    >
                      <span className="map-number">
                        {i === 6 ? "∞" : `0${i}`}
                      </span>
                      <div>
                        <small>{roomYears[i]}</small>
                        <strong>{roomNames[i]}</strong>
                      </div>
                      {visits.includes(i) ? (
                        <Check size={17} />
                      ) : (
                        <ArrowRight size={17} />
                      )}
                    </button>
                  ))}
                </div>
                <div className="passport-stamps">
                  {chapters.map((c, i) => (
                    <span
                      key={c.group}
                      className={keys.includes(i + 1) ? "stamped" : ""}
                    >
                      <Heart size={17} />
                      <small>{c.year}</small>
                    </span>
                  ))}
                </div>
                <p className="subtle">
                  Look for a golden heart in each year gallery. Each one keeps a
                  little surprise.
                </p>
              </>
            )}
            {panel === "story" && (
              <>
                <span className="mini-label">
                  {room >= 1 && room <= 4
                    ? roomYears[room]
                    : "HOW OUR STORY BEGAN"}
                </span>
                <h2>{chapters[room >= 1 && room <= 4 ? room - 1 : 0].title}</h2>
                {langButtons}
                <p className="long-letter" lang={lang}>
                  {chapters[room >= 1 && room <= 4 ? room - 1 : 0][lang]}
                </p>
                <span className="handwritten">Forever in our collection.</span>
                <button className="small-link" onClick={album}>
                  Open the photographs <ArrowRight size={16} />
                </button>
              </>
            )}
            {panel === "album" && (
              <>
                <span className="mini-label">
                  THE PRIVATE COLLECTION · {photos.length} MEMORIES + 4 FUTURE DREAMS
                </span>
                <h2>The moments we keep.</h2>
                <div className="album-tabs">
                  {[
                    ...chapters.map((c) => ({ group: c.group, title: c.year })),
                    ...special.map((s) => ({ group: s.group, title: s.title })),
                    { group: futureGroup, title: "Our future dreams" },
                  ].map((g) => (
                    <button
                      key={g.group}
                      className={albumGroup === g.group ? "active" : ""}
                      onClick={() => setAlbumGroup(g.group)}
                    >
                      {g.title}
                    </button>
                  ))}
                </div>
                <div className="album-grid">
                  {photoList.map((p, i) => (
                    <button key={p.id} onClick={() => openPhoto(p)}>
                      <img
                        src={p.src}
                        alt={futureMemory(p.id)?.title || `Memory ${i + 1} from ${p.group}`}
                        loading="lazy"
                      />
                      <span>
                        {futureMemory(p.id)?.title || `MEMORY ${String(i + 1).padStart(2, "0")}`} <span>↗</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {panel === "memory" && selected && (
              <>
                <div className="inspection-photo">
                  <img
                    src={selected.src}
                    alt={memory?.title || `A memory from ${selected.group}`}
                  />
                  <div className="inspection-actions">
                    <button
                      aria-label="Previous photograph"
                      onClick={() =>
                        setSelected(
                          photoList[
                            (photoIndex - 1 + photoList.length) %
                              photoList.length
                          ],
                        )
                      }
                    >
                      <ChevronLeft />
                    </button>
                    <span>
                      {photoIndex + 1} / {photoList.length}
                    </span>
                    <button
                      aria-label="Next photograph"
                      onClick={() =>
                        setSelected(
                          photoList[(photoIndex + 1) % photoList.length],
                        )
                      }
                    >
                      <ChevronRight />
                    </button>
                  </div>
                </div>
                <div className="inspection-note">
                  <span className="mini-label">
                    {memory?.date || `THE ${selected.group} COLLECTION`}
                  </span>
                  <h2>{memory?.title || "A little piece of us."}</h2>
                  <p className="subtle">
                    {memory?.place ||
                      "An ordinary moment. An irreplaceable memory."}
                  </p>
                  {langButtons}
                  <p lang={lang}>
                    {memory
                      ? memory[lang]
                      : lang === "en"
                        ? "I kept this photograph because it is part of the life we have shared. A moment to come back to, together."
                        : "මේ පින්තූරය අපි බෙදාගත්ත ජීවිතයේ පුංචි මොහොතක්. ඔයා එක්ක ආයෙත් මතක් කරන්න පුළුවන් මතකයක්."}
                  </p>
                  <span className="handwritten">With you, always.</span>
                  <button
                    className="small-link"
                    onClick={() => setPanel("album")}
                  >
                    See this collection <ArrowRight size={16} />
                  </button>
                </div>
              </>
            )}
            {panel === "future" && (
              <>
                <span className="mini-label">
                  A LETTER FOR OUR NEXT CHAPTER
                </span>
                <h2>
                  All the days
                  <br />
                  <em>still to come.</em>
                </h2>
                {langButtons}
                <p className="long-letter" lang={lang}>
                  {future[lang]}
                </p>
                <span className="handwritten">With all my love, Janidu</span>
                <div className="guest-note">
                  <h3>Your words belong here, too.</h3>
                  <p>
                    This note stays on this browser. Copy it to send it to me.
                  </p>
                  <textarea
                    value={reply}
                    aria-label="Your message back"
                    placeholder="Dear you…"
                    onChange={(e) => {
                      setReply(e.target.value);
                      try {
                        localStorage.setItem(
                          "museum-reply",
                          JSON.stringify(e.target.value),
                        );
                      } catch {}
                    }}
                  />
                  <button
                    className="small-link"
                    disabled={!reply.trim()}
                    onClick={() =>
                      navigator.clipboard
                        .writeText(reply)
                        .then(() => setToast("Your note is copied."))
                        .catch(() =>
                          setToast(
                            "Select the note and copy it using your browser.",
                          ),
                        )
                    }
                  >
                    <Copy size={15} /> Copy my note
                  </button>
                </div>
              </>
            )}
            {panel === "help" && (
              <>
                <span className="mini-label">MAKE YOURSELF AT HOME</span>
                <h2>A visit, at your pace.</h2>
                <div className="help-steps">
                  <div>
                    <Compass />
                    <h3>Look all around</h3>
                    <p>
                      Drag the view with your mouse or finger. Turn a full 360°
                      and look up at the ceiling.
                    </p>
                  </div>
                  <div>
                    <ArrowUp />
                    <h3>Walk through our story</h3>
                    <p>
                      {live
                        ? "Use W A S D or the on-screen arrows to walk. Use the glowing floor arrow to glide into the next room."
                        : "Use the glowing floor arrow or “Walk to next room” to visit the next 360° viewpoint."}
                    </p>
                  </div>
                  <div>
                    <ImageIcon />
                    <h3>Stay a little longer</h3>
                    <p>
                      Touch a photograph to look closer. Open Photos for every
                      picture and special milestone.
                    </p>
                  </div>
                  <div>
                    <Heart />
                    <h3>Find the little surprises</h3>
                    <p>
                      There is a golden heart in each year gallery. The cinema
                      and one last room wait at the end.
                    </p>
                  </div>
                </div>
                <button
                  className="gold-button"
                  onClick={() => (entered ? close() : visit(0))}
                >
                  I’m ready <ArrowRight size={16} />
                </button>
              </>
            )}
            {panel === "settings" && (
              <>
                <span className="mini-label">YOUR VISIT</span>
                <h2>Settle into the moment.</h2>
                <div className="setting-row">
                  <div>
                    <strong>Gentle motion</strong>
                    <small>Shorter transitions and fewer effects.</small>
                  </div>
                  <button
                    className={`switch ${reduced ? "on" : ""}`}
                    role="switch"
                    aria-checked={reduced}
                    aria-label="Reduce motion"
                    onClick={() => setReduced(!reduced)}
                  >
                    <span />
                  </button>
                </div>
                <div className="setting-row">
                  <div>
                    <strong>Live 3D walkthrough</strong>
                    <small>
                      {glAvailable
                        ? "Walk freely inside the connected building. Turn off for rendered 360° viewpoints."
                        : "Your browser is using the rendered 360° museum."}
                    </small>
                  </div>
                  <button
                    className={`switch ${live ? "on" : ""}`}
                    disabled={!glAvailable}
                    role="switch"
                    aria-checked={live}
                    aria-label="Use live 3D"
                    onClick={() => {
                      setLive(!live);
                      setCommand({
                        id: Date.now(),
                        room,
                        position: centers[room],
                        duration: 0.1,
                      });
                    }}
                  >
                    <span />
                  </button>
                </div>
                <button
                  className="outline-button voice-link"
                  onClick={() => setPanel("voice")}
                >
                  <Mic size={17} /> Add a personal voice message{" "}
                  <ArrowRight size={16} />
                </button>
                <button
                  className="small-link reset-progress"
                  onClick={() => {
                    setKeys([]);
                    setVisits([]);
                    setToast("Your museum passport is ready for a new visit.");
                  }}
                >
                  <RotateCcw size={14} /> Reset discoveries and visits
                </button>
              </>
            )}
            {panel === "voice" && (
              <VoiceRecorder
                url={voice}
                mime={voiceMime}
                onQuiet={() => {
                  setSound(false);
                  videoEl?.pause();
                }}
                onSave={(b) => {
                  if (voiceObject.current)
                    URL.revokeObjectURL(voiceObject.current);
                  voiceObject.current = URL.createObjectURL(b);
                  setVoice(voiceObject.current);
                  setVoiceMime(b.type);
                }}
              />
            )}
          </div>
        </div>
      )}
      {dateGate && !entered && (
        <Suspense
          fallback={<div className="world-loading">Preparing your key…</div>}
        >
          <DateLock
            webgl={glAvailable}
            reduced={reduced}
            onClose={() => setDateGate(false)}
            onEnter={() => {
              setDateGate(false);
              visit(0);
            }}
          />
        </Suspense>
      )}
      <div
        className={`film-player ${showPlayer ? "open" : ""}`}
        role={showPlayer ? "dialog" : undefined}
        aria-modal={showPlayer ? true : undefined}
        aria-label="Our anniversary film"
        ref={showPlayer ? dialog : undefined}
        aria-hidden={!showPlayer}
      >
        <button
          className="close-panel"
          aria-label="Close film player"
          onClick={() => {
            setShowPlayer(false);
            if (!live) videoEl?.pause();
          }}
        >
          <X />
        </button>
        <div className="film-title">
          <span className="mini-label">THE MUSEUM OF US PRESENTS</span>
          <h2>Four years. One love.</h2>
        </div>
        <video
          ref={setVideoEl}
          playsInline
          controls={showPlayer}
          preload="metadata"
          poster="/video/poster.jpg"
          onPlay={() => {
            setPlaying(true);
            setCurtainsOpen(true);
          }}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setToast("There is one more room waiting for you.");
          }}
        >
          <source src="/video/our-story.mp4" type="video/mp4" />
          <track
            kind="captions"
            src="/video/our-story.vtt"
            srcLang="en"
            label="English"
            default
          />
        </video>
        <div className="film-caption">
          <a href="/video/our-story.mp4" download>
            <Download size={14} /> Keep our film
          </a>
          <button className="small-link" onClick={() => visit(6)}>
            One last room <ArrowRight size={16} />
          </button>
        </div>
        <div className="short-clips">
          <span>THREE LITTLE CHAPTERS TO KEEP</span>
          {[1, 2, 3].map((i) => (
            <a key={i} href={`/video/chapter-${i}.mp4`} download>
              <Download size={12} /> Clip 0{i}
            </a>
          ))}
        </div>
      </div>
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
