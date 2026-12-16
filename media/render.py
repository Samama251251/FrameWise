"""Generate FrameWise animated lessons. Supply a four-second narration WAV per cue, concatenated for each lesson."""
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
import json,math,sys,subprocess
from pathlib import Path
from functools import lru_cache
work=Path(sys.argv[1])
font=TTFont('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
font.flavor=None
font.save(work/'inter.ttf')
@lru_cache(None)
def style(size,weight):
 f=ImageFont.truetype(work/'inter.ttf',size)
 f.set_variation_by_axes([weight])
 return f
def text(x,y,s,size=30,c='#ffffff',weight=600):
 d.text((x,y),str(s),font=style(size,weight),anchor='mm',fill=c)
def rect(x,y,w,h,r,c):
 d.rounded_rectangle((x-w/2,y-h/2,x+w/2,y+h/2),r,fill=c)
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
def progress(t):
 t=min(1,max(0,t))
 return t*t*(3-2*t)
def graph(i,t,quick=False):
 teal='#54efd0'; amber='#ffbc78';ink='#0b1922';slate='#a5bdc8'
 for x in range(28,1280,32):
  for y in range(142,573,32):d.point((x,y),'#42606b')
 nodes=[(154,360),(434,204),(767,204),(590,517),(1126,360)]
 edges=[(0,4,9),(0,1,3),(1,2,2),(2,4,2),(0,3,5),(3,4,6)]
 on=[[],[0],[1],[1,2],[1,2],[1,2,3],[1,2,3],[1,2,3]][i]
 for j,(a,b,n) in enumerate(edges):
  p,q=nodes[a],nodes[b]
  d.line([p,q],fill='#385160',width=6)
  hue=amber if j==0 else teal
  amount=progress(t/1.5) if on and j==on[-1] and i in [1,2,3,5] else 1
  if j in on and amount>0:d.line([p,mix(p,q,amount)],fill=hue,width=8)
  x,y=mix(p,q,.5)
  rect(x,y,62,47,14,ink)
  text(x,y,n,31,hue if j in on else slate)
 for a,(x,y) in enumerate(nodes):
  lit=any(a in edges[j][:2] for j in on)
  hue=amber if i==1 else teal
  d.ellipse((x-46,y-46,x+46,y+46),fill=hue if lit else '#163445',outline=hue if lit or a in (0,4) else '#587a8a',width=3)
  text(x,y,'ABCDE'[a],39,ink if lit else 'white',700)
 label=['SHORTEST PATH     /     A  to  E     /     EDGE WEIGHTS IN MINUTES','DIRECT ROUTE      A  to  E      /      TOTAL TIME   9 MIN','FIRST STOP      A  to  B      /      TOTAL TIME   3 MIN','NEXT STOP      B  to  C      /      EDGE COST   2 MIN','DISTANCE TO C      /      3 + 2 = 5 MINUTES','FINAL STOP      C  to  E      /      EDGE COST   2 MIN','FASTEST ROUTE     A to B to C to E     /     7 MINUTES','TIME SAVED      /      9 - 7 = 2 MINUTES'][i]
 y=644 if i in (1,2,3,5,6) else 76
 if quick:
  y=76 if i in (2,3) else 644
  label={1:"DIRECT ROUTE     /     A  to  E     /     9 MINUTES",6:"VIA  B  AND  C     /     3 + 2 + 2 = 7 MINUTES"}.get(i,label)
 rect(640,y,1180,94,18,'#14303b')
 text(640,y,label,32,amber if i==1 else teal,700)
def cards(i,t):
 ink='#242037';violet='#673fd4'; coral='#ff8d65'
 a=[[8,2,5,1,6],[2,8,5,1,6],[2,5,8,1,6],[2,5,8,1,6],[2,5,8,1,6],[1,2,5,8,6],[1,2,5,6,8],[1,2,5,6,8]]
 before=a[max(0,i-1)]
 after=a[i]
 active=[8,2,5,None,1,1,6,None][i]
 for j in range(5):
  x=236+202*j
  rect(x,354,174,204,21,'#e5e0dc')
  text(x,500,'0'+str(j),23,'#766f80',500)
 for n in sorted(before,key=lambda n:n==active):
  j,k=before.index(n),after.index(n)
  u=progress((t-.72)/1.4)
  x=236+202*(j+(k-j)*u)
  y=354
  if n==active and i in [1,5,6,2]:
   y-=114*(progress(t/.65)-progress((t-2.15)/.62))
  fill=coral if n==active and t<2.8 else (violet if k<[1,2,3,3,3,4,5,5][i] and (j==k or t>2.65) else '#fffdf8')
  rect(x,y+6,172,202,20,'#dcd5ce')
  rect(x,y,172,202,20,fill)
  text(x,y,n,90,'white' if fill==violet else ink,690)
 label=['INSERTION SORT     /     FIVE UNSORTED VALUES','INSERT  2     /     SHIFT  8  ONE PLACE RIGHT','INSERT  5     /     POSITION BETWEEN  2  AND  8','SORTED PREFIX     /     2  <  5  <  8','NEXT VALUE     /     1  IS SMALLER THAN  2','SHIFT RIGHT     /     8,  5,  2     /     INSERT  1','LAST INSERTION     /     5  <  6  <  8','SORT COMPLETE     /     1  <  2  <  5  <  6  <  8'][i]
 y=645 if i in (0,3,4,7) else 76
 rect(640,y,1160,89,13,ink)
 text(640,y,label,34,'#ffffff',680)
keys=json.load(open('media/lessons.json'))
if '--quick' in sys.argv:
 fps=24
 proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(fps),'-i','-','-an','-c:v','libx264','-threads','2','-g','24','-pix_fmt','yuv420p','-preset','veryfast','-crf','16',str(work/'quick-silent.mp4')],stdin=subprocess.PIPE)
 srt=''
 for i in range(1,7):
  srt+=f'{i}\n00:00:{4*(i-1):02},000 --> 00:00:{4*i:02},000\n{keys["route"][i]}\n\n'
  for f in range(fps*4):
   im=Image.new('RGB',(1280,720),'#0b1922')
   d=ImageDraw.Draw(im)
   graph(i,f/fps,True)
   if i==1 and f==0:im.save('public/poster.jpg',quality=94)
   proc.stdin.write(im.tobytes())
 proc.stdin.close()
 Path('public/quick.srt').write_text(srt)
 sys.exit(proc.wait())
for name,lines in keys.items():
 if name=='tutorial':continue
 srt=''
 for i,s in enumerate(lines):
  srt+=f'{i+1}\n00:00:{4*i:02},000 --> 00:00:{4*i+4:02},000\n{s}\n\n'
 Path('public/'+name+'.srt').write_text(srt)
 fps=20
 proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(fps),'-i','-','-an','-c:v','libx264','-threads','2','-g','20','-pix_fmt','yuv420p','-preset','veryfast','-crf','16',str(work/(name+'-silent.mp4'))],stdin=subprocess.PIPE)
 for f in range(fps*4*len(lines)):
  i=f//(fps*4);t=f/fps%4
  im=Image.new('RGB',(1280,720),'#0b1922' if name=='route' else '#f7f3ed')
  d=ImageDraw.Draw(im)
  (graph if name=='route' else cards)(i,t)
  if f in [0,104,475]:im.save(work/f'{name}-{f}.png')
  proc.stdin.write(im.tobytes())
 proc.stdin.close()
 assert proc.wait()==0
