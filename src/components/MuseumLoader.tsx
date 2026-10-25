import { useEffect, useRef, useState } from 'react';
import './MuseumLoader.css';

// Single-line paths let each letter be written, rather than revealing a text outline.
const letters: Record<string, { w: number; d: string }> = {
 J: {w:46,d:'M8 15 Q29 5 43 11 M34 10 L26 62 Q19 81 8 70 Q1 62 11 57'},
 a: {w:32,d:'M25 40 Q14 30 6 49 Q0 67 12 64 Q23 60 25 40 L22 61 Q24 69 33 57'},
 n: {w:34,d:'M4 63 L10 37 L5 57 Q21 26 27 41 L22 59 Q23 68 34 56'},
 i: {w:19,d:'M8 38 L3 59 Q4 69 19 55 M11 23 L12 22'},
 d: {w:34,d:'M24 41 Q13 31 6 49 Q1 66 13 63 Q26 58 30 12 Q24 13 22 44 L20 60 Q23 68 34 55'},
 u: {w:35,d:'M9 37 L4 55 Q1 73 19 58 L27 37 L22 60 Q25 69 35 55'},
 '&': {w:49,d:'M41 60 Q16 43 18 25 Q20 13 30 19 Q40 30 15 44 Q1 52 9 63 Q26 78 43 40 M35 45 L48 44'},
 K: {w:51,d:'M8 65 L19 12 M9 17 Q18 8 25 12 M49 13 Q32 37 14 39 Q30 31 32 51 Q36 70 49 58'},
 v: {w:32,d:'M5 38 Q2 55 9 65 Q23 53 25 35 Q23 47 33 44'},
 e: {w:30,d:'M5 51 Q29 46 21 37 Q12 30 5 47 Q-1 69 17 62 L30 53'},
 s: {w:27,d:'M24 38 Q9 30 8 42 Q6 49 18 52 Q27 64 8 66 Q1 65 3 60 M20 61 L28 54'},
 h: {w:35,d:'M4 64 Q21 6 16 10 Q7 12 8 54 Q20 29 27 41 L22 59 Q24 68 35 55'},
};
const inscription = 'Janidu & Kaveesha';
let penX = 0;
const strokes = [...inscription].flatMap((char, index) => {
 if (char === ' ') { penX += 18; return []; }
 const glyph = letters[char], x = penX; penX += glyph.w;
 return [{ ...glyph, x, index }];
});
const sketchRows = Array.from({length: 34}, (_, i) => `${i ? 'L' : 'M'}${i%2 ? 1030 : -6} ${i*47} L${i%2 ? -6 : 1030} ${i*47+23}`).join(' ');

export default function MuseumLoader({ ready, onComplete }: { ready: boolean; onComplete: () => void }) {
 const [assetsReady, setAssetsReady] = useState(false);
 const [artReady, setArtReady] = useState(false);
 const [finished, setFinished] = useState(false);
 const [leaving, setLeaving] = useState(false);
 const [slow, setSlow] = useState(false);
 const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
 const skip = useRef<HTMLButtonElement>(null);
 const closing = useRef(false);
 const [stage, setStage] = useState('Sketching a little piece of us…');
 useEffect(() => {
  skip.current?.focus();
  let active = true;
  const images: HTMLImageElement[] = [];
  const preload = (src: string) => new Promise<void>(resolve => {
   const img = new Image(); images.push(img);
   img.onload = img.onerror = () => resolve(); img.src = src;
  });
  Promise.all([preload('/loader/hands-sketch.webp'),preload('/loader/hands-photo.webp')]).then(() => {
   if (active) setArtReady(true);
  });
  Promise.all([preload('/panoramas/exterior.jpg'),preload('/panoramas/exterior-foreground.webp')]).then(() => {
   if (active) setAssetsReady(true);
  });
  const timeout = setTimeout(() => { if (active) setSlow(true); },10000);
  return () => { active=false; clearTimeout(timeout); images.forEach(img => {img.onload=null;img.onerror=null;}); };
 }, []);
 useEffect(() => {
  if (!artReady) return;
  const ids = [setTimeout(() => setStage('Filling our story with colour…'),reduced ? 0 : 2900),
   setTimeout(() => {setFinished(true);setStage('Your private museum awaits.');},reduced ? 150 : 6200)];
  return () => ids.forEach(clearTimeout);
 }, [artReady,reduced]);
 useEffect(() => {
  if (!finished || !ready || !assetsReady) return;
  setLeaving(true);
 }, [finished,ready,assetsReady]);
 useEffect(() => {
  if (!leaving) return;
  const timer=setTimeout(onComplete,reduced ? 0 : 850);
  return () => clearTimeout(timer);
 }, [leaving,onComplete,reduced]);
 const dismiss = () => { if (!closing.current) {closing.current=true;setLeaving(true);} };
 return <section className={`museum-loader ${artReady ? 'is-drawing' : ''} ${leaving ? 'is-leaving' : ''} ${reduced ? 'is-gentle' : ''}`} role="dialog" aria-modal="true" aria-label="Welcome to Janidu and Kaveesha’s museum">
  <div className="loader-halo" aria-hidden="true" />
  <span className="loader-edition">THE MUSEUM OF US <i /> CHAPTER IV</span>
  <div className="loader-composition">
   <div className="loader-perspective">
    <div className="loader-paper">
     <svg className="loader-drawing" viewBox="0 0 1024 1536" aria-hidden="true">
      <defs><mask id="pencil-reveal"><path className="loader-pencil-stroke" d={sketchRows} fill="none" stroke="white" strokeWidth="65" pathLength="1" /></mask></defs>
      <image href="/loader/hands-sketch.webp" width="1024" height="1536" opacity=".08" />
      <image href="/loader/hands-sketch.webp" width="1024" height="1536" mask="url(#pencil-reveal)" />
     </svg>
     <img className="loader-colour" src="/loader/hands-photo.webp" alt="Janidu and Kaveesha holding hands" />
     <div className="loader-paper-shine" aria-hidden="true" />
     <div className="loader-pencil" aria-hidden="true"><i /></div>
    </div>
   </div>
   <div className="loader-signature">
    <svg viewBox={`0 0 ${penX+8} 88`} role="img" aria-label="Janidu & Kaveesha">
     {strokes.map(g => <path key={g.index} d={g.d} transform={`translate(${g.x+4} 0)`} pathLength="1" style={{animationDelay:`${.8+g.index*.2}s`}} />)}
    </svg>
    <span className="loader-dedication">FOUR YEARS. STILL CHOOSING YOU.</span>
   </div>
  </div>
  <div className="loader-bottom">
   <p role="status">{slow && !(ready && assetsReady) ? 'Taking a little longer. You can continue below.' : stage}</p>
   <span className={`loader-line ${ready && assetsReady ? 'is-ready' : ''}`} aria-hidden="true"><i /></span>
   <button ref={skip} onClick={dismiss} className="loader-skip">{slow ? 'Continue to museum' : 'Skip introduction'} <span aria-hidden="true">↗</span></button>
  </div>
 </section>;
}
