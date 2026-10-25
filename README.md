# The Museum of Us — 4th Anniversary · Version 2.4

A full-screen, first-person museum for 28 October 2026, built for Janidu and Kaveesha using all 98 supplied photographs. The architecture is modeled in Blender; it is a connected building with an entrance, domed grand hall, four year galleries, private cinema, and final room.

## Run on your PC

Install Node.js 22.12 or newer. Extract this ZIP, open the `museum-of-us` folder in VS Code, and run in its terminal:

```bash
npm install
npm run dev
```

Open the localhost URL printed by Vite, normally http://localhost:4173. Keep the terminal open. Do not open index.html directly: modules and microphone access need a web server.

සිංහල: ZIP එක extract කරලා `museum-of-us` folder එක VS Code වලින් open කරන්න. Terminal එකේ `npm install`, ඉන්පසු `npm run dev` දෙන්න. පෙන්වන localhost link එක browser එකෙන් විවෘත කරන්න.

## 25 October 2026 update

- Replaced the Switzerland and Growing Old Together future portraits with the requested revised images. Both the four wall exhibits and the photo viewer use the new versions.
- Added an opening pencil-art introduction from the supplied hand-holding photograph: CSS 3D paper, animated graphite reveal, colour fill, and individually drawn Janidu & Kaveesha lettering. It runs on each page load; Skip introduction is always available. Reduced-motion preferences remove the animated wait.
- Entry waits for the layout and entrance image loads, with a visible continue option for slow connections. No fabricated percentage or heavy WebGL loader is required.
- Original and generated loader artwork are in source-assets/loader; optimized assets are in public/loader. Generation details are included beside the source art.

## The experience

- **Unlock our story:** select Enter our museum, enter Year **2022**, Month **10**, Day **28**, and watch the golden lock open. The lock uses live 3D where supported and an animated CSS 3D fallback.
- **Enter the building:** opening double doors and an eye-level guided camera in live 3D.
- **Look around:** drag with a mouse or finger through a full 360°. Look up at the coffered ceilings and ribbed dome.
- **Walk:** W/A/S/D, arrow keys, or on-screen buttons. The floor arrow takes you along the corridor to the next room. The map lets you revisit any room.
- **Explore:** six framed exhibits in each gallery, page controls in live 3D, and the Photos panel for all 98 photographs and six special milestone collections. A photograph opens at full aspect ratio.
- **Discover:** a golden heart in each year gallery reveals a personal memory. Discoveries are saved in the current browser; they never lock the cinema or finale.
- **Cinema:** click the on-screen curtain button or Start our film. The red curtains gather outside the screen; columns sit at the sides. Playback controls stay in a small lower bar. Pausing keeps the curtains open. The 60-second anniversary film plays on the screen in both live 3D and 360° mode. The enlarged player includes captions, native controls, the full-film download, and three short-clip downloads.
- **Final room:** a photograph reveal, animated anniversary dedication, bilingual future letter, and browser-local reply that can be copied.
- **Voice:** record or upload a real personal voice note. It can be played in the cinema, downloaded, and saved locally.

The live walk requires WebGL 2. If unavailable, the same Blender rooms are explored as perspective-correct, draggable 360° panoramas with matching photo hotspots, room navigation, discoveries, cinema, and letters. These are fixed viewpoints, not free movement. Settings can select this lighter mode and reduce animation.

## Build and host

```bash
npm run build
npm run preview
```

The ready-to-host files are in `dist/`. A prebuilt copy is included in the ZIP. Use the Vite preset, `npm run build`, and output directory `dist` on a static host. No API keys, backend, database, or paid services are needed.

The existing review site remains owner-private. Your girlfriend needs access granted through the host before visiting that private version. Keep the source repository and photo assets private. A noindex tag does not provide access protection.

This project uses React, TypeScript, Vite, Three.js, React Three Fiber, and Drei. It retains the existing Vite architecture; it has not been migrated to Next.js. The scene components can be reused in a Next.js client component.

## October 22 improvements

Six supplied missing photos fill the last live-gallery pages: 2022–2023 now has 18 photographs (three full pages), and 2024 has 24 (four full pages). All 98 photographs remain available in Photos. The JK monogram and PRIVATE ANNIVERSARY EXHIBITION OF JANIDU & KAVEESHA identify the homepage.

## October 23 improvements

The homepage uses React Bits Lightfall in museum gold (`#D8B879`) at 50% layer opacity. A matching transparent foreground keeps the light behind the building, with synchronized desktop/mobile crops and camera drift. Reduced motion pauses the effect. Lightfall requires WebGL 2; the original exterior remains visible when unavailable.

The Grand Hall welcome note has one minimize button. Minimizing leaves a compact Welcome note button that restores the panel. This preference is saved locally. The original galleries are retained without the abandoned statue additions. The curtain-opening button remains restricted to the private cinema.

Lightfall source is in `src/components/Lightfall.tsx`; its upstream license is in `licenses/react-bits-LICENSE.md`.

## October 24 — Four future dreams

Four original AI-generated portraits imagine Janidu and Kaveesha's wedding, Switzerland holiday, family with one boy and one girl, and growing old together. The Unwritten Chapter has two labeled gold frames on each side wall. Every frame opens a full-resolution portrait with an English/Sinhala message; all four also appear in Photos → Our future dreams.

`src/futureExhibits.ts` owns captions and messages. `public/gallery-layout.json` owns wall positions. Live 3D frame geometry and plaques are added by `src/experience/FutureFrame.tsx`; `FutureWalls.tsx` projects the same exhibits into 360° mode. These frames are runtime additions, so the original Blender building and GLB remain unchanged. Preserve the future-room frame entries when regenerating gallery-layout.json in Blender.

Optimized website images are in `public/future/`. Full-resolution originals and the generation prompts are in `source-assets/future/`. The portraits show imagined futures and fictional children, not predictions of their appearance.

## Editable source

| Change | File |
| --- | --- |
| English/Sinhala stories and future letter | `src/content.ts` |
| Photo groupings and original filename mapping | `src/photos.json` |
| Room navigation, dialogs, reveals, cinema | `src/App.tsx` |
| Animated date lock | `src/experience/DateLock.tsx` |
| First-person camera, collisions, live photos, doors and curtains | `src/experience/Walkthrough.tsx` |
| Spherical panorama renderer and projected hotspots | `src/experience/PanoramaView.tsx` |
| Voice capture/upload | `src/experience/VoiceRecorder.tsx` |
| Interface and motion | `src/style.css` |
| Frame placement and panorama camera positions | `public/gallery-layout.json` |
| Complete editable Blender building | `source-assets/museum-of-us-v2.blend` |
| Blender architectural generator | `scripts/build-museum-v2.py` |
| High-resolution panorama generation | `scripts/render-museum-hd.py` |

## Add your voice for her device

1. Open Settings → **Add a personal voice message**.
2. Record with microphone permission or upload an audio file.
3. Stop, listen, and download the recording. Local recordings do not automatically appear on another device.
4. Copy it into `public/audio/`, preserving its actual extension.
5. Set `src/config.ts` to the file URL, for example:

```ts
export const personalVoiceFile: string = '/audio/personal-message.webm';
```

6. Build and redeploy. The cinema now plays that bundled recording for visitors.

Microphone capture requires HTTPS or localhost and MediaRecorder support. A previously saved local recording takes precedence over the bundled recording in the same browser. Use a fresh browser profile to review the bundled version.

සිංහල: Settings → Add a personal voice message → Record → Stop → Download. Recording එක `public/audio/` ඇතුළට දාලා `src/config.ts` එකේ ඒ file path එක දීලා නැවත build සහ deploy කරන්න.

## Blender architecture

`public/models/museum-v2.glb` is the connected building, compressed with Draco to approximately 2 MB. Its decoder is bundled in `public/draco/`; no external decoder CDN is needed. The editable Blender file includes materials, render lighting, photo textures and bevel modifiers. Runtime photo planes and the film are supplied by React, while doors and curtains retain separate animation pivots. It is original stylized architecture, not a photogrammetry scan.

The building uses meters, Three.js Y-up, and forward -Z. Room centers are hall Z=2; year rooms Z=-16,-32,-48,-64; theater Z=-82; final room Z=-100. Portal walls are Z=8,-8,-24,-40,-56,-72,-92 with 4.5 m-wide openings. The theater screen is on the left wall, leaving a clear central route to the finale. Collisions constrain exterior walls, door openings, benches, cinema furniture and the final plinth.

To regenerate with Blender 4.3.2:

```bash
blender -b --python scripts/build-museum-v2.py -- --render
blender -b source-assets/museum-of-us-v2.blend --python scripts/render-museum-hd.py
```

Run both commands for the final export and high-resolution visitor panoramas. The HD script adjusts curtain pivots before exporting the runtime GLB. Blender is needed only to edit/regenerate architecture; the site itself does not require it. The walkthrough loads this complete connected model.

## Film, clips and music

- `public/video/our-story.mp4`: 60-second, 1280×720 H.264/AAC animated photo film.
- `public/video/chapter-1.mp4` through `chapter-3.mp4`: three 18-second clips.
- `public/video/our-story.vtt`: English captions.
- `public/audio/our-four-seasons.m4a`: original 80-second piano-like instrumental loop.

The original personal film and music are preserved. No commercial song or fabricated personal voice is included. Photos keep their supplied content with EXIF orientation applied; detail views preserve the whole image.

## Story choices

The start is 28 October 2022 and first date is 2 November 2023. The unclear “May 17, 2021” reunion date is not inserted into the chronology. The Valentine exhibit says February 2026, matching the folder without assuming February 14. “Mandarina, Colombo” interprets the supplied “madrina hotel.” Her name is Kaveesha; the homepage and entrance are personalized for Janidu & Kaveesha.

## Verification and limits

TypeScript, production build, asset references, panorama dimensions, and the compressed GLB structure are checked. Browser checks verify wrong-date rejection, the 2022/10/28 unlock, curtain reveal, pause/resume, portrait cinema framing, and the rendered 360° experience, photo inspection, Sinhala copy, collectible reveal, cinema playback and final letter, including a phone-width layout.

The available preview browser disables WebGL. The building and render source have been verified in Blender, but the live GPU walkthrough still needs a check on the intended phone/laptop. Live microphone capture is not simulated; test your actual recording on the device before the anniversary. Browser-local notes and discoveries do not sync across devices.
