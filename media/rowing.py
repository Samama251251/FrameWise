"""Render an original 24-second double sculls race for the comparison player."""
import json, math, random, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

work = Path(sys.argv[1])
font = TTFont('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
font.flavor = None
font.save(work/'race.ttf')
def face(size, weight):
    f = ImageFont.truetype(work/'race.ttf',size)
    f.set_variation_by_axes([weight])
    return f

lines = json.loads(Path('media/rowing.json').read_text())['rowing']
Path('public/rowing.srt').write_text('\n'.join(
    f'{i+1}\n00:00:{i*3:02},000 --> 00:00:{i*3+3:02},000\n{s}\n'
    for i,s in enumerate(lines)))
titles = [
    ('RIVER CUP','DOUBLE SCULLS','100 M TO GO'),
    ('RACE SPLIT','BLUE AHEAD','GOLD CHASING'),
    ('LIVE GAP','HALF A LENGTH','BLUE LEADS'),
    ('RIVER CUP','LEVEL BOWS','FINAL SPRINT'),
    ('LEAD CHANGE','GOLD FIRST','BLUE SECOND'),
    ('FINAL PUSH','BLUE GAINS','GAP NARROWS'),
    ('RIVER CUP','PHOTO FINISH','LAST STROKES'),
    ('RESULT','GOLD WINS','BY 0.12 SEC'),
]
navy = '#071928'
a,b = face(31,820),face(30,700)
graphics = []
for k,(tag,headline,stat) in enumerate(titles):
    panel = Image.new('RGB',(960,94),navy)
    d = ImageDraw.Draw(panel)
    y = 55 if k%2 else 39
    d.rounded_rectangle((24,y-25,291,y+25),6,'#a5f2d9')
    for x,label,f,c in [(158,tag,a,navy),(480,headline,a,'white'),(795,stat,b,'#ffdc69')]:
        d.text((x,y),label,font=f,anchor='mm',fill=c)
    d.line((657,y-16,657,y+16),'#738b9b',2)
    graphics.append(panel)

rng = random.Random(12)
ripples = [(rng.randrange(1920),rng.randrange(705),rng.randrange(7,70),
            rng.choice(['#197580','#09616e','#207e89','#146b77'])) for _ in range(1650)]
small = face(26,800)
def boat(d,x,y,phase,color):
    # Draw at double resolution. The blades pivot about the two outriggers.
    def oval(cx,cy,w,h,c):
        d.ellipse((x+cx-w,y+cy-h,x+cx+w,y+cy+h),c)
    for side in (-1,1):
        for j in range(12):
            xx = (phase*45+j*34)%408
            h = side*(15+xx*.11+4*math.sin(j*23))
            d.line((x-255-xx,y+h,x-318-xx,y+h+side*7),'#65b9ba',3)
        d.line((x+260,y,x-280,y+side*38),'#83cfd1',3)
    oval(0,6,281,24,'#084753')
    oval(0,0,281,20,'#ffffff')
    oval(-3,0,266,16,color)
    for seat in (-68,68):
        oval(seat,0,55,14,navy)
        stroke = math.cos(phase)
        for side in (-1,1):
            pivot = (x+seat,y+side*39)
            d.line([(x+seat-37,y),pivot,(x+seat+37,y)],'#bbc8ca',4)
            reach = 97*stroke
            blade = (x+seat+reach,y+side*(143-30*stroke**2))
            grip = (x+seat-reach*.24,y+side*9)
            d.line([grip,pivot,blade],navy,5)
            d.line([blade,(blade[0]+reach*.19,blade[1]+side*20)],'white',11)
            d.line([(x+seat+20+stroke*16,y+side*10),grip],'#eda779',7)
        oval(seat+20+stroke*16,0,19,15,'#f3f6f7')
        oval(seat+18+stroke*16,0,15,13,color)
        oval(seat+13+stroke*16,0,10,10,'#452e25')
        oval(seat+10+stroke*16,0,8,9,'white')
    oval(274,0,6,6,'white')

fps = 24
proc = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24',
    '-s','960x540','-r',str(fps),'-i','-','-i','public/rowing.mp3','-c:v','libx264',
    '-threads','3','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-g','24',
    '-c:a','aac','-movflags','+faststart','Demos/rowing.mp4'],stdin=subprocess.PIPE)
# Tracking camera follows the midpoint of the two bows.
gaps = [340,315,212,90,0,-94,-52,-32,-32]
for n in range(24*fps):
    t = n/fps
    k = int(t//3)
    gap = gaps[k]+(gaps[k+1]-gaps[k])*(t/3-k)
    water = Image.new('RGB',(1920,704),'#116f7b')
    d = ImageDraw.Draw(water)
    speed = 268
    for x,y,w,c in ripples:
        xx = (x-t*speed)%1920
        d.line((xx,y,xx+w,y-2),c,3)
    for y in (10,352,694):
        for j in range(14):
            x = j*156-(t*speed)%156
            d.ellipse((x-8,y-7,x+8,y+7),'#ff8760' if t>16 else '#f7dd82')
    finish = 960+281+16+(21-t)*speed
    d.line((finish,0,finish,704),'white',7)
    for i,(name,col) in enumerate([('BLUE','#2887ff'),('GOLD','#ffc333')]):
        y = 176+352*i
        boat(d,960+gap*(.5-i),y,4.0*t+i*.8,col)
        d.rounded_rectangle((28,y-27,174,y+27),9,navy)
        d.rectangle((28,y-18,35,y+18),col)
        d.text((103,y),name,fill='white',font=small,anchor='mm')
    frame = Image.new('RGB',(960,540),navy)
    frame.paste(water.resize((960,352),Image.Resampling.BILINEAR),(0,94))
    frame.paste(graphics[k],(0,0 if k%2 else 446))
    proc.stdin.write(frame.tobytes())
proc.stdin.close()
if proc.wait():
    raise RuntimeError('MP4 encoding failed')
