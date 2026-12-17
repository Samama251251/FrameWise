import sys
duration = float(sys.argv[1]) if len(sys.argv)>1 else 4
import os,json,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
for key,lines in json.load(open('lessons.json')).items():
 audio=[]
 for i,s in enumerate(lines):
  for speed in [1.01,1.10,1.22,1.35]:
   x,r=k.create(s,voice='am_michael' if key in ("route","rowing") else 'af_heart',speed=speed,lang='en-us')
   if len(x)<r*(duration-.24):break
  print(key,i,len(x)/r,flush=True)
  x=x*(.8/np.max(np.abs(x)))
  audio.extend([np.zeros(int(.14*r)),x,np.zeros(int(duration*r)-int(.14*r)-len(x))])
 sf.write(key+'.wav',np.concatenate(audio),r)
