# Grades NASA's Mars map (assets/mars-nasa.jpg, NASA 3D Resources, free of copyright) for the globe.
# Writes mars-color.jpg (relief shading removed, regraded, sharpened) and mars-relief.jpg (R: slope to the east, G: slope to the north).
import cv2,numpy as np
W,H=2048,1024
src=cv2.imread('assets/mars-nasa.jpg').astype(np.float32)/255
im=cv2.resize(src,(W,H),interpolation=cv2.INTER_LANCZOS4)
wrap=lambda a,p=128:cv2.copyMakeBorder(cv2.copyMakeBorder(a,0,0,p,p,cv2.BORDER_WRAP),p,p,0,0,cv2.BORDER_REPLICATE)
def blur(a,s,p=128):return cv2.GaussianBlur(wrap(a,p),(0,0),s)[p:-p,p:-p]
L=cv2.cvtColor(np.clip(im,0,1),cv2.COLOR_BGR2GRAY)
# the map has hillshading baked in, lit from the equator side and the west: the fine part of its brightness is the slope towards that light
fine=L-blur(L,7);fine/=.02+np.sqrt(blur(fine*fine,40));fine=np.tanh(fine*.55)
# finer ground than the map can show: ridged noise, the same everywhere
rng=np.random.default_rng(7);h=np.zeros((H,W),np.float32);det=np.zeros((H,W),np.float32)
for s,a in ((5,.5),(2.6,.35),(1.3,.25)):
    n=blur(rng.standard_normal((H,W)).astype(np.float32),s);n/=n.std();det+=a*(1-np.abs(n)*1.2)
h+=det*.55
lat=(np.arange(H)+.5)/H*np.pi;stretch=np.clip(1/np.sin(lat),1,6)[:,None]
ns=np.tanh((np.arange(H)/H-.5)*9)[:,None]
gx=fine*.95+(np.roll(h,-1,1)-np.roll(h,1,1))*.5*np.minimum(stretch,2.2);gy=np.zeros_like(h);gy[1:-1]=(h[:-2]-h[2:])*.5;gy-=fine*.9*ns
polar=np.clip((np.abs(np.arange(H)/H-.5)-.42)/.06,0,1)[:,None];gx*=1-polar*.8;gy*=1-polar*.8
rel=np.dstack([np.clip(.5-(0*h),0,1),np.clip(.5+gy*.22,0,1),np.clip(.5+gx*.22,0,1)])  # BGR
# colour: flatten the baked shading a little, then regrade ochre to rust, plains to peach, dark ground to umber-violet
base=blur(L,2.2)*.62+L*.38
snow=np.clip((im.min(2)-.52)/.22,0,1);snow=blur(snow.astype(np.float32),.8)
t=np.clip((base-.27)/(.60-.27),0,1)
stops=np.array([0,.22,.45,.68,.86,1.]);cols=np.array([[44,20,24],[92,38,30],[158,66,38],[204,98,54],[222,126,74],[238,168,116]],np.float32)/255
out=np.dstack([np.interp(t,stops,cols[:,i]) for i in (2,1,0)]).astype(np.float32)
# broad colour drift so the plains are not one flat orange
n=blur(rng.standard_normal((H,W)).astype(np.float32),44);n/=n.std();out*=1+n[...,None]*np.array([.075,.045,.02])
out*=1+(np.clip(h,-6,6)*.013)[...,None]
out=out*(1-snow[...,None])+np.array([.93,.95,.98])*snow[...,None]*np.clip(.72+L[...,None]*.4,0,1.04)
out=out+(out-np.dstack([blur(out[...,i].astype(np.float32),1.4) for i in range(3)]))*.7
cv2.imwrite('assets/mars-color.jpg',np.clip(out*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,84])
cv2.imwrite('assets/mars-relief.jpg',np.clip(rel*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,80])
