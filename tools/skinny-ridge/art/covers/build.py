"""Khal's ChatGPT cover (idea B, Vertigo, made 1 Jan 2027 under the old name) with its title taken off and the new one on, and portrait and square versions laid out from the same painting.
  python3 build.py vertigo.png title.png title-wide.png OUTDIR"""
import cv2, numpy as np, sys, os
from PIL import Image
B=cv2.imread(sys.argv[1]); H,W=B.shape[:2]; OUT=sys.argv[4]; os.makedirs(OUT,exist_ok=True)
P=np.array([(980,125),(1035,78),(1080,76),(1550,38),(1600,42),(1638,75),(1640,300),(1622,500),(1480,535),(1320,566),(945,614),(922,580),(955,335),(972,270)],float)+(130,150)
m=np.zeros((H,W),'u1'); cv2.fillPoly(m,[P.round().astype(int)],255)
# the land: borrowed from the land around it
s,k=B[150:1080,985:1920],m[150:1080,985:1920]; lab=cv2.cvtColor(s,cv2.COLOR_BGR2Lab); o=lab.copy(); cv2.xphoto.inpaint(lab,cv2.bitwise_not(k),o,cv2.xphoto.INPAINT_SHIFTMAP); I=B.copy(); I[150:1080,985:1920]=cv2.cvtColor(o,cv2.COLOR_Lab2BGR)
Y,X=np.mgrid[:H,:W].astype('f4'); hz=np.where(X<1480,431+.318*(X-1042),694+.33*(X-1500))
for x in range(1095,1140): # a stray bit of sleeve
    y=np.arange(360,475); I[y,x]=I[np.clip(y+13,0,H-1),x+48]
# take the step in tone out of the join: same detail, edges matched to the painting
L=(m>0)&(Y>hz+6)&(X<1465); from scipy.ndimage import distance_transform_edt as dt; ix=dt(~L,return_distances=False,return_indices=True); src=I[ix[0],ix[1]]; L=L.astype('u1')*255; y0,y1,x0,x1=np.where(L.any(1))[0][0],np.where(L.any(1))[0][-1],np.where(L.any(0))[0][0],np.where(L.any(0))[0][-1]; I=cv2.seamlessClone(src,I,L,(int(x0+x1+1)//2,int(y0+y1+1)//2),cv2.NORMAL_CLONE)
# the sky: a smooth fit to the sky that is left
b,g,r=[B[...,i].astype('f4') for i in range(3)]; sky=(m==0)&(X>1000)&(Y<hz-45)&(b>215)&(r<95)
T=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3,y**3,x*x*y,x*y*y],-1); u,v=X/1000,Y/1000; C,*_=np.linalg.lstsq(T(u[sky],v[sky]),B[sky].astype('f4'),rcond=None)
F=(T(u,v)@C).clip(0,255); rng=np.random.default_rng(1); F+=rng.normal(0,1.2,F.shape); a=np.clip((hz-58-Y)/40,0,1)*(cv2.GaussianBlur(m,(0,0),5)/255.)*(cv2.dilate(m,np.ones((9,9)))>0); near=np.where(X<1275,30,98); a=np.where(m>0,np.maximum(a,np.clip((hz-near-Y)/14,0,1)),a)[...,None]
I=(I*(1-a)+F*a).clip(0,255).astype('u1')
def up(img,n):   # more sky above: carry on the colour change of the top rows
    h=90; t=cv2.GaussianBlur(img[:h].astype('f4'),(0,0),25); base=t[:12].mean(0); sl=(t[:30].mean(0)-t[50:80].mean(0))/50; sl=cv2.GaussianBlur(sl[None],(0,0),120)[0]; base=cv2.GaussianBlur(base[None],(0,0),40)[0]
    k=np.arange(n,0,-1)[:,None,None]; e=base[None]+sl[None]*np.minimum(k,260)*.55; e+=rng.normal(0,1.2,e.shape); return np.vstack([e.clip(0,255).astype('u1'),img])
pil=lambda a:Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB)); ttl,wide=map(Image.open,sys.argv[2:4])
def put(im,w,x,y,ttl=ttl): t=ttl.resize((w,round(ttl.height*w/ttl.width)),Image.LANCZOS); im.paste(t,(x,y),t); return im
cv2.imwrite(OUT+'/plate.png',I)
put(pil(I),800,1062,178).save(OUT+'/cover-landscape-1920x1080.png')
q=up(I[:1040,50:1090],520); put(pil(q).resize((800,1200),Image.LANCZOS),500,162,14).save(OUT+'/cover-portrait-800x1200.png')
q=up(I[:1050,66:1346],230); put(pil(q).resize((800,800),Image.LANCZOS),660,128,16,wide).save(OUT+'/cover-square-800x800.png')
# the site's own: share picture, card, tab icon
L=pil(I); put(L,800,1062,178).crop((0,20,1920,1028)).resize((1200,630),Image.LANCZOS).save(OUT+'/title.png'); Image.open(OUT+'/cover-square-800x800.png').save(OUT+'/square.png'); pil(I).crop((640,20,1060,440)).resize((180,180),Image.LANCZOS).save(OUT+'/icon.png')
