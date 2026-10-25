import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Frame } from './types';

/** Physical frames and legible plaques; photos are supplied by Photograph. */
export default function FutureFrame({ frame }: { frame: Frame }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 264;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#171c16'; c.fillRect(0, 0, 1200, 264);
    c.strokeStyle = '#b69655'; c.lineWidth = 5; c.strokeRect(8, 8, 1184, 248);
    c.textAlign = 'center'; c.fillStyle = '#f1d9a4';
    c.font = '70px Georgia'; c.fillText(frame.label || '', 600, 112);
    c.fillStyle = '#cbbd9c'; c.font = '36px Georgia';
    c.fillText(frame.subtitle || '', 600, 181);
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [frame.label, frame.subtitle]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group position={frame.position} rotation={frame.rotation}>
    {[-1, 1].map(sign => <group key={sign}>
      <mesh position={[sign * (frame.width / 2 + .065), 0, .03]}>
        <boxGeometry args={[.13, frame.height + .26, .13]} />
        <meshStandardMaterial color="#c9a35f" metalness={.72} roughness={.3} />
      </mesh>
      <mesh position={[0, sign * (frame.height / 2 + .065), .03]}>
        <boxGeometry args={[frame.width, .13, .13]} />
        <meshStandardMaterial color="#c9a35f" metalness={.72} roughness={.3} />
      </mesh>
      <mesh position={[sign * (frame.width / 2 + .015), 0, .105]}>
        <boxGeometry args={[.022, frame.height, .025]} />
        <meshBasicMaterial color="#efd598" />
      </mesh>
    </group>)}
    <mesh position={[0, -frame.height / 2 - .48, .03]}>
      <boxGeometry args={[2.5, .55, .08]} />
      <meshStandardMaterial color="#b69655" metalness={.6} roughness={.4} />
    </mesh>
    <mesh position={[0, -frame.height / 2 - .48, .076]}>
      <planeGeometry args={[2.48, .54]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  </group>;
}
