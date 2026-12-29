"""Render the original plastic snap, steam puff and film rustle. No runtime synthesis."""
import math,random,struct,subprocess
rng=random.Random(374)
for name,ms in [('snap',83),('steam',340),('film',430)]:
 samples=[]
 slow=0
 for i in range(44100*ms//1000):
  t=i/44100; p=t*1000/ms
  n=rng.uniform(-1,1); slow=.74*slow+.26*n
  if name=='snap':
   v=(.72*math.sin(6.283*(1290*t-4650*t*t))+.3*n)*math.exp(-87*t)+.23*math.sin(20200*t)*math.exp(-200*abs(t-.021))
  elif name=='steam':v=(n*.19+slow*.52)*math.sin(math.pi*p)**1.5
  else:v=(slow+.2*n)*(.25+.61*math.sin(p*51+p*p*56)**6)*math.sin(math.pi*p)+.5*math.sin(2680*t)*math.exp(-110*abs(t-.35))
  samples.append(int(24500*v*min(1,i/32,(1-p)*30)))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','44100','-ac','1','-i','-','-map_metadata','-1','-b:a','96k','mobile/assets/'+name+'.mp3'],input=struct.pack('<%dh'%len(samples),*samples),check=True)
