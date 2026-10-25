import { useCallback, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import MuseumLoader from './components/MuseumLoader';

function MuseumEntry() {
 const [intro, setIntro] = useState(true);
 const [ready, setReady] = useState(false);
 const onReady = useCallback(() => setReady(true), []);
 const onComplete = useCallback(() => {
  setIntro(false);
  requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.enter-button')?.focus());
 }, []);
 return <>
  <div inert={intro} aria-hidden={intro || undefined} style={{height:'100%'}}><App onReady={onReady} /></div>
  {intro && <MuseumLoader ready={ready} onComplete={onComplete} />}
 </>;
}
createRoot(document.getElementById('root')!).render(<MuseumEntry />);
