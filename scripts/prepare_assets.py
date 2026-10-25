from PIL import Image,ImageOps,ImageDraw,ImageFont
import zipfile,io,json,pathlib,numpy as np,wave,argparse,subprocess
P=pathlib.Path(__file__).resolve().parents[1]; rows=[]
parser=argparse.ArgumentParser();parser.add_argument('--input-dir',type=pathlib.Path,required=True);args=parser.parse_args()
for folder in ['public/photos','public/audio','public/video']: (P/folder).mkdir(parents=True,exist_ok=True)
for archive,kind in [('4 YEAR photos.zip','year'),('specail memory.zip','special')]:
 z=zipfile.ZipFile(args.input_dir/archive)
 for n in z.namelist():
  if not n.lower().endswith('.jpg'): continue
  im=ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(n)))).convert('RGB'); im.thumbnail((1500,1500))
  slug=f'{kind}-{len(rows):03d}'; im.save(P/f'public/photos/{slug}.webp',quality=86)
  rows.append({'id':slug,'group':n.split('/')[1],'kind':kind,'src':f'/photos/{slug}.webp','width':im.width,'height':im.height,'original':n})
(P/'src/photos.json').write_text(json.dumps(rows,indent=2))
# An original, slowly arpeggiated piano-like instrumental. No sampled or commercial music.
sr=24000; duration=80; sound=np.zeros(sr*duration,dtype=np.float32)
chords=[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59]]
for beat in range(128):
 t0=beat*.6; chord=chords[(beat//8)%4]; midi=chord[[0,1,2,3,2,1,3,1][beat%8]]+(12 if beat%16>7 else 0); freq=440*2**((midi-69)/12)
 t=np.arange(sr*3)/sr; note=(np.sin(2*np.pi*freq*t)*np.exp(-t*1.3)+.3*np.sin(2*np.pi*freq*2*t)*np.exp(-t*2.5)+.12*np.sin(2*np.pi*freq*3*t)*np.exp(-t*4))*np.minimum(t/.012,1)*.18
 start=int(t0*sr); end=min(start+len(note),len(sound));sound[start:end]+=note[:end-start]
sound*=np.minimum(np.arange(len(sound))/sr/3,1)*np.minimum((len(sound)-np.arange(len(sound)))/sr/4,1)
with wave.open(str(P/'public/audio/our-four-seasons.wav'),'w') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes((np.clip(sound,-1,1)*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(P/'public/audio/our-four-seasons.wav'),'-c:a','aac','-b:a','128k',str(P/'public/audio/our-four-seasons.m4a')],check=True)
(P/'public/audio/our-four-seasons.wav').unlink()
# Film title cards keep photographs intact and use a cinematic side-by-side layout.
work=P/'film-work';work.mkdir(exist_ok=True)
font=next((f for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf','C:/Windows/Fonts/georgia.ttf','/System/Library/Fonts/Supplemental/Georgia.ttf'] if pathlib.Path(f).exists()),None)
small=next((f for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','C:/Windows/Fonts/arial.ttf','/System/Library/Fonts/Supplemental/Arial.ttf'] if pathlib.Path(f).exists()),None)
if not font or not small: raise RuntimeError('Install DejaVu Serif and Sans fonts to regenerate film cards.')
scenes=[('October 28, 2022','An ordinary day.\nAn extraordinary beginning.',None),('Our first date','November 2, 2023.\nFinally, a moment that was ours.','1st date'),('Your milestone','At BMICH, I saw your hard work\nbecome a memory to treasure.','gf diploma'),('Twenty-one','Your happiness was\nmy favourite part of the day.','gf 21st bd'),('Loved by you','That birthday at Mandarina.\nYou made me feel so special.','gf treat for me my bd'),('A little world of us','Kingsbury, February 2026.\nAnother reason to hold you close.','feb 12 2026 valantine day'),('A dream, shared','My degree day was brighter\nbecause you were beside me.','my degree day'),('Through every season','We are still learning.\nI want to love you with more care.',None),('Chapter five awaits','More laughter. More understanding.\nMore ordinary days together.','my degree day'),('Happy four years','If I could choose again,\nI would still choose you.',None)]
for i,(title,body,group) in enumerate(scenes):
 c=Image.new('RGB',(1280,720),'#121111');d=ImageDraw.Draw(c)
 d.line((60,75,1220,75),fill='#9c8157',width=1);d.text((65,40),'THE MUSEUM OF US  /  A FILM FOR YOU',font=ImageFont.truetype(small,14),fill='#c7ab7d')
 if group:
  row=next(r for r in rows if r['kind']=='special' and r['group']==group);im=Image.open(P/('public'+row['src'])); im=ImageOps.contain(im,(540,530));c.paste(im,(700+(540-im.width)//2,110+(530-im.height)//2));x=65;y=250;fs=39
 else:x=110;y=260;fs=54
 d.text((x,y),title,font=ImageFont.truetype(font,fs),fill='#f7edda');d.multiline_text((x,y+90),body,font=ImageFont.truetype(small,22),fill='#c4bcb1',spacing=14)
 d.text((65,667),f'28.10.2022 — 28.10.2026                                     CHAPTER {i+1:02}',font=ImageFont.truetype(small,13),fill='#ad9067');c.save(work/f'{i:02}.jpg',quality=95)
print('Prepared',len(rows),'photos, original soundtrack, 10 film scenes')
