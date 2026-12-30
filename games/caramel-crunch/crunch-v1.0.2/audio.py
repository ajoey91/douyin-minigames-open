import math,random,subprocess,struct
r=random.Random(213)
for j,name in enumerate(['snap','squish','pop']):
 samples=[]
 bursts=[(0,1),(.011,.63),(.031,.4),(.056,.35),(.091,.24),(.132,.15)]
 for i in range(17640):
  t=i/44100
  if j==0:
   a=sum(w*math.exp(-125*(t-d))*(r.uniform(-1,1)+.35*math.sin((t-d)*22340)) for d,w in bursts if t>=d)
  else:
   k=[0,150,310][j]
   a=math.sin(6.283*k*(t+(.032 if j==1 else .066)*(1-math.exp(-40*t))))*math.exp(-16*t)*min(1,t*650)+.12*r.uniform(-1,1)*math.exp(-35*t)
   if j==2 and t>.083:a+=.53*math.sin(3490*(t-.083))*math.exp(-22*(t-.083))
  samples.append(int(24600*math.tanh(a)))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','44100','-ac','1','-i','-','-b:a','96k','mobile/assets/'+name+'.mp3'],input=struct.pack('<17640h',*samples),check=True)
