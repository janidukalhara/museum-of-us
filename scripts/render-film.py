import subprocess,pathlib
p=pathlib.Path(__file__).resolve().parents[1];work=p/'film-work'
for i in range(10):
 subprocess.run(['ffmpeg','-y','-loglevel','error','-loop','1','-i',str(work/f'{i:02}.jpg'),'-vf',"scale=1280:720,zoompan=z='min(zoom+0.00012,1.025)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=180:s=1280x720:fps=30,fade=t=in:st=0:d=0.6,fade=t=out:st=5.4:d=0.6",'-t','6','-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-threads','2',str(work/f'clip-{i:02}.mp4')],check=True)
(work/'list.txt').write_text('\n'.join(f"file 'clip-{i:02}.mp4'" for i in range(10)))
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(work/'list.txt'),'-i',str(p/'public/audio/our-four-seasons.m4a'),'-c:v','copy','-af','afade=t=out:st=56:d=4','-c:a','aac','-shortest','-movflags','+faststart',str(p/'public/video/our-story.mp4')],check=True)
# Three standalone short clips as additional editing assets.
for i,start in enumerate([0,18,42]):
 subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(start),'-i',str(p/'public/video/our-story.mp4'),'-t','18','-c','copy','-movflags','+faststart',str(p/f'public/video/chapter-{i+1}.mp4')],check=True)
print('60-second finale and three short clips ready')
