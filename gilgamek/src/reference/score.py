from scipy import signal as ss
import numpy as np,json
from scipy.io import wavfile
sr=48000
rng=np.random.default_rng(86)
duration=27
R=np.zeros((sr*duration,2),float)
TAU=2*np.pi
def t(d):return np.arange(round(d*sr))/sr
def env(x,a,d):return (1-np.exp(-x/a))*np.exp(-x/d)
def noise(x,lo,hi):
 v=ss.sosfilt(ss.butter(2,[lo,hi],btype='bandpass',fs=sr,output='sos'),rng.normal(size=len(x)))
 return v/max(v.std(),1e-7)
def tone(x,h):return np.sin(TAU*h*x)
def sweep(x,h1,h2,d):return np.sin(TAU*(h2*x+(h1-h2)*d*(1-np.exp(-x/d))))
def put(v,start,L=.22,pan=0):
 i=int(round(start*sr));n=min(i+len(v),len(R));j=max(0,i)
 if n<=j:return
 part=v[j-i:n-i].copy()
 k=min(len(part),750)
 part[-k:]*=np.linspace(1,0,k)
 R[j:n]+=part[:,None]*np.array([np.sqrt(1-pan),np.sqrt(1+pan)])*L
# distant filtered wind and a slow mechanical bass pulse
x=t(duration)
for pan in (-.7,.7):
 put(noise(x,72,314)*(.4+.19*tone(x,.24)+.1*tone(x,.46))+.03*noise(x,510,2720),0,.055,pan)
 put(noise(x,30,63)+.7*tone(x,37.2+pan*.031),0,.023,pan)
for i in range(9):
 a=i*3.0
 u=t(4.5)
 for j,h in enumerate([48.999,73.416,98.,146.83,195.99]):
  h*=([1,1,1,1,1,1,1,1,1] if j<2 else [1,1,1.12246,1.05946,1,1.1892,1.12246,1,1])[i]
  put((.8*tone(u,h)+.58*tone(u,h+.38))*env(u,.6,2.2),a,.052*(.74**j),(-1)**j*.27)
 for j in (0,1.158,1.507,2.236):
  u=t(.69)
  put((sweep(u,101,48,.042)+noise(u,145,196)*.124)*env(u,.004,.171),a+j,.095)
def clang(time,k,p):
 u=t(.34)
 sound=0
 for h in (198,369,544,870,1435,2094,3131):
  sound=sound+tone(u,h*rng.uniform(.98,1.017))*env(u,.00053,rng.uniform(.014,.083))*.22
 put(sound+.59*noise(u,1300,5950)*env(u,.00044,.01),time,k,p)
def stride(time,p,k):
 u=t(.685)
 put(sweep(u,146,36,.041)*env(u,.001,.112)+.83*noise(u,46,157)*env(u,.003,.122)+.431*noise(u,227,1462)*env(u,.001,.061),time,k,p)
 clang(time+.013,k*.88,p)
 clang(time+.078,k*.27,p*.7)
 put((sweep(u,193,432,.221)*.19+noise(u,617,3075)*.147+noise(u,110,413)*.28)*env(u,.056,.134),time-.309,k*.67,p)
for i in range(41):stride(3.52/2/2.59*i,(-1)**i*.133,.18*rng.uniform(.8,1.09))
for j in [3.7,4.97,6.3,9.024,10.36,11.93,12.92,16.601,18.13,19.74,21.421]:
 stride(j,.5 if j<7 or j>14 else -.5,.091)
def cannon(a,k,p):
 u=t(2.75)
 blast=noise(u,300,6434)*env(u,.0003,.035)*.66+noise(u,64,705)*env(u,.00071,.141)*.78+noise(u,31,79)*env(u,.011,.405)*.47
 blast+=sweep(u,167,42,.048)*env(u,.00052,.211)*.99
 put(blast,a,.72*k,p)
 put(blast,a+.142,.172*k,-p*.8)
 put(blast,a+.34,.059*k,0)
 clang(a+.197,.187*k,p)
 clang(a+.402,.159*k,p)
 put(noise(u,1099,3743)*env(u,.021,.161)+.18*sweep(u,599,322,.238)*env(u,.02,.26),a+.021,.078*k,p)
def impact(a,k,p,boom):
 u=t(3.1)
 put(noise(u,117,3021)*env(u,.0005,.072)+noise(u,33,122)*env(u,.004,.246)+.611*sweep(u,137,36,.092)*env(u,.0015,.406),a,k,p)
 if boom:
  put((noise(u,54,477)*.84+noise(u,32,66)*.97)*env(u,.023,.651),a+.148,k*.467,p)
  put((noise(u,41,150)*1.19+noise(u,351,1000)*.42)*env(u,.009,.281),a+.638,k*.55,-p*.47)
  stride(a+1.035,p,.25)
 for i in range(14 if boom else 4):clang(a+rng.uniform(.038,1.034 if boom else .267),rng.uniform(.016,.143),rng.uniform(-.85,.85))
with open("test/events.json") as f:events=json.load(f)
for e in events:
 p=.29 if e['t'] in (6.05,12.71,21.58) else -.213
 if e['from']:p=-p
 cannon(e['t'],.74 if e['from'] else 1,p)
 impact(e['end'],.535 if e['kill']==1 else .303,-p,e['kill']==1)
R=ss.sosfilt(ss.butter(2,28,'highpass',fs=sr,output='sos'),R,axis=0)
R=np.tanh(R*1.61)*.61
R*=np.clip(np.minimum(x/.24,(27-x)/.87),0,1)[:,None]
wavfile.write('test/score.wav',sr,(R*32767).astype('int16'))
