"""Render news graphics and six shots from NASA/JPL-Caltech's onboard video."""
from pathlib import Path
import json, sys, subprocess
from PIL import Image, ImageDraw, ImageFont
work = Path(sys.argv[1]).resolve()
lines = json.loads(Path('media/mars.json').read_text())['mars']
rover = '1376:1040:280:1112'
shots = [
    (173,rover,'PERSEVERANCE','18 FEB 2021'),
    (15.5,'1904:1520:0:288','PARACHUTE','30% SPEED'),
    (31.2,'2240:1800:848:0','HEAT SHIELD','SEPARATION'),
    (124,'2240:1800:848:0','JEZERO CRATER','MARS'),
    (169,'1376:1080:280:0','SKY CRANE','ROVER VIEW'),
    (179.5,rover,'TOUCHDOWN','JEZERO CRATER')
]
def font(size,weight):
    f=ImageFont.truetype(str(work/'inter.ttf'),size)
    f.set_variation_by_axes([weight])
    return f
with open('public/quick.srt','w') as srt, open(work/'cuts.txt','w') as cuts:
    for i,(start,crop,title,detail) in enumerate(shots):
        print(f'{i+1}\n00:00:{4*i:02},000 --> 00:00:{4*i+4:02},000\n{lines[i]}\n',file=srt)
        print(f"file 'shot{i}.mp4'",file=cuts)
        top = i in (1,2)
        layer = Image.new('RGBA',(960,540))
        d = ImageDraw.Draw(layer)
        for y in range(160):
            alpha = int(246*min(1,(160-y)/90))
            row = y if top else 539-y
            d.line((0,row,960,row),fill=(9,16,27,alpha))
            d.line((0,539-row,960,539-row),fill=(9,16,27,int(228*min(1,(160-y)/85))))
        y = 55 if top else 485
        left,right = font(34,780),font(30,550)
        w1,w2 = d.textlength(title,left),d.textlength(detail,right)
        x = (960-w1-w2-42)/2
        d.text((x,y),title,font=left,fill='white',anchor='lm')
        d.rectangle((x+w1+19,y-14,x+w1+22,y+15),fill='#ff9462')
        d.text((x+w1+42,y),detail,font=right,fill='#ffc19a',anchor='lm')
        d.text((940,116 if top else 418),'NASA/JPL-Caltech',font=font(16,550),anchor='rm',fill='white',stroke_width=1,stroke_fill='#23232a')
        layer.save(work/'overlay.png')
        subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(start),'-threads','3','-i','mars.mp4','-i','overlay.png','-filter_complex',f'[0:v]crop={crop},fps=20,scale=960:-2,crop=960:540,setsar=1[v];[v][1:v]overlay=0:0,format=yuv420p[out]','-map','[out]','-t','4','-an','-c:v','libx264','-threads','3','-crf','17','-preset','veryfast','-g','20',f'shot{i}.mp4'],cwd=work,check=True)
