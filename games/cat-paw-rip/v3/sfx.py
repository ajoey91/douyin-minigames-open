import numpy as np,subprocess
rng=np.random.default_rng(712)
for name,d in zip(['scratch','rip','pop'],[.13,.27,.49]):
 t=np.arange(int(44100*d))/44100
 p=t/d
 n=rng.normal(size=len(t))
 n=np.convolve(n,[.13,.24,.26,.24,.13],'same')
 if name=='pop':
  a=np.sin(6.283*(350*t+920*t*t))*np.exp(-12*t)+.2*n*np.exp(-25*t)
  for k in range(4):
   u=np.maximum(0,t-.09-.063*k)
   a+=.47*np.sin(6.283*(900*u-2550*u*u))*np.exp(-40*u)
 else:
  a=n*(.16+np.sin(120*t+13*p*p)**6)*(.92-.6*p)
  if name=='rip':a+=.23*np.sin(6.283*(149*t-195*t*t))*(1-p)
 a*=np.minimum(1,t*900)*np.minimum(1,(d-t)*90)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar','44100','-ac','1','-i','-','-b:a','96k','mobile/assets/'+name+'.mp3'],input=(a*23200/max(abs(a))).astype('<i2').tobytes(),check=True)
