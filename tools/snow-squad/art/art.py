import cv2, numpy as np, subprocess, re
from PIL import Image, ImageFilter
import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); G=''      # writes into out/ beside this file
# ---- title
t=open(G+'source-title.svg').read(); S=re.search(r'translate\(0 0\)" d="(M20 0H90[^"]*)"',t).group(1)
L=[(0,S),(117,'M20 0H92L112 20V116L134 150H20L0 130V20Z M42 33V117H64L48 91H70V33Z'),(255,'M0 0H42V117H70V0H112V130L92 150H20L0 130Z'),(376,'M20 0H92L112 20V150H70V105H42V150H0V20Z M42 33V73H70V33Z'),(497,'M0 0H91L112 21V129L91 150H0Z M42 33V117H70V33Z')]
def word(i,tr,ls): return f'<g id="{i}" transform="{tr}">'+''.join(f'<path fill-rule="evenodd" transform="translate({x} 0)" d="{d}"/>' for x,d in ls)+'</g>'
two=re.sub(r'<g id="b".*?</g>\n?',lambda m:word('b','translate(10 161)',L)+'\n',t,count=1,flags=re.S); two=two.replace('width="704" height="396" viewBox="0 0 704 396"','width="712" height="396" viewBox="0 0 712 396"'); open('out/snow-squad-title.svg','w').write(two)
one=two.replace('translate(10 161)','translate(622 0)').replace('width="712" height="396" viewBox="0 0 712 396"','width="1340" height="278" viewBox="40 -46 1340 278"'); open('out/snow-squad-title-one-line.svg','w').write(one)
for n,w in(('snow-squad-title',2400),('snow-squad-title-one-line',3000)): subprocess.run(['rsvg-convert','-w',str(w),f'out/{n}.svg','-o',f'out/{n}.png'],check=True)
# ---- cut the riders out
im=cv2.imread(G+'source-landscape.png'); H,W=im.shape[:2]
def cut(x0,y0,x1,y1,pad=14,it=8,sky=None):
  c=im[y0:y1,x0:x1]; m=np.full(c.shape[:2],cv2.GC_PR_FGD,np.uint8); m[:4]=m[-4:]=0; m[:,:4]=m[:,-4:]=0
  if sky is not None: m[sky(c)]=cv2.GC_PR_BGD
  b=np.zeros((1,65)); f=np.zeros((1,65)); cv2.grabCut(c,m,None,b,f,it,cv2.GC_INIT_WITH_MASK); a=((m==1)|(m==3)).astype(np.uint8)
  n,l,s,_=cv2.connectedComponentsWithStats(a); big=s[1:,4].max(); a=np.isin(l,[i for i in range(1,n) if s[i,4]>big*.06]).astype(np.uint8)
  inv=1-a; n,l,s,_=cv2.connectedComponentsWithStats(inv); 
  return c,a*255
def issky(c):
  h=cv2.cvtColor(c,cv2.COLOR_BGR2HSV).astype(int); return (h[...,0]>102)&(h[...,0]<114)&(h[...,1]>185)&(h[...,2]>150)
R={'green':(1138,488,1470,790),'blue':(1416,678,1626,866),'yellow':(1650,684,1872,940)}
C={}
for k,b in R.items():
  c,a=cut(*b,sky=issky); C[k]=(c,a); v=np.full_like(c,(200,60,255)); k3=a[...,None]/255; cv2.imwrite(f'cut_{k}.png',(c*k3+v*(1-k3)).astype(np.uint8))
  np.save(f'm_{k}.npy',a)

for k,(x0,y0,x1,y1) in {'blue':(90,88,134,122),'yellow':(86,128,200,208)}.items():
  c,a=C[k]; s=c[y0:y1,x0:x1].astype(int); hole=((s[...,0]-s[...,2]>38)&(s[...,0]>165)).astype(np.uint8); hole=cv2.morphologyEx(hole,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(hole); hole=np.isin(l,[i for i in range(1,n) if st[i,4]>25]); a[y0:y1,x0:x1][hole]=0
# ---- an empty sky to work on
bg=im.copy(); sk=issky(im)&(np.arange(W)[None]>1000); sk=cv2.erode(sk.astype(np.uint8),np.ones((15,15),np.uint8))>0; sk[:300]=0; sk[850:]=0
yy,xx=np.nonzero(sk); pick=np.random.default_rng(3).choice(len(yy),60000); f=lambda y,x:np.stack([np.ones_like(x),x,y,x*x,y*y,x*y,y*y*y],-1); X=f(yy[pick]/1000.,xx[pick]/1000.); K=np.linalg.lstsq(X,im[yy[pick],xx[pick]].astype(float),rcond=None)[0]
gy,gx=np.mgrid[0:H,0:W]; SK=f(gy/1000.,gx/1000.)@K+np.random.default_rng(1).normal(0,1.2,(H,W,1))
def gone(k,low=9999):
  global bg; x0,y0,x1,y1=R[k]; m=np.zeros((H,W),np.uint8); m[y0:y1,x0:x1]=C[k][1]; m=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((41,41),np.uint8)),np.ones((17,17),np.uint8)); up=m.copy(); up[low:]=0; q=cv2.GaussianBlur(up,(0,0),3)[...,None]/255.; bg=(bg*(1-q)+SK*q).clip(0,255).astype(np.uint8); m[:low]=0
  if m.any(): bg=cv2.inpaint(bg,m,5,cv2.INPAINT_TELEA)
gone('green'); gone('blue',868); gone('yellow',760); cv2.imwrite('bg.png',bg)
def taller(top):      # more sky above, and the tip the tall tree lost
  ref=bg[40:60,300:1300].reshape(-1,3).mean(0) if False else np.median(bg[0:30,1100:1800].reshape(-1,3),0); y=np.arange(top)[::-1][:,None,None]/top; s=ref*(1-.30*y)+np.array([120,30,0.])*.30*y; s=np.repeat(s,W,1)+np.random.default_rng(2).normal(0,1.2,(top,W,1))
  o=bg.astype(float); m=cv2.GaussianBlur(issky(bg).astype(np.float32),(0,0),1.5)[...,None]; r=np.clip(1-np.arange(H)/260,0,1)[:,None,None]; r=r*r*(3-2*r); o=o+(ref-cv2.GaussianBlur(bg[:3],(0,0),60).mean(0)[None])*r*m
  out=np.clip(np.vstack([s,o]),0,255).astype(np.uint8)
  p=bg[216:286,158:222]; a=(~issky(p)).astype(np.uint8)*255; n,l,st,_=cv2.connectedComponentsWithStats(a); a=np.where(l==1+st[1:,4].argmax(),255,0).astype(np.uint8); z=.95; p=cv2.resize(p,None,fx=z,fy=z); a=cv2.GaussianBlur(cv2.resize(a,None,fx=z,fy=z),(0,0),.8)[...,None]/255.; h,w=p.shape[:2]; r0=(~issky(bg[0:6,0:110])).sum(0); cx=int((np.arange(110)*r0).sum()/max(r0.sum(),1)); X0=max(cx-w//2,0); Y0=top-h+26; a[-26:]*=np.linspace(1,0,26)[:,None,None]; out[Y0:Y0+h,X0:X0+w]=(out[Y0:Y0+h,X0:X0+w]*(1-a)+p*a).astype(np.uint8); return out
def put(dst,k,x,y,sc,rot=0):
  c,a=C[k]; h,w=a.shape; M=cv2.getRotationMatrix2D((w/2,h/2),rot,sc); nw,nh=int(w*sc*1.15),int(h*sc*1.15); M[0,2]+=nw/2-w/2; M[1,2]+=nh/2-h/2
  a=cv2.GaussianBlur(cv2.erode(a,np.ones((2,2),np.uint8)),(0,0),.7); c2=cv2.warpAffine(c,M,(nw,nh),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(float); a2=cv2.warpAffine(a,M,(nw,nh),flags=cv2.INTER_CUBIC)/255.
  if sc>1.1: bl=cv2.GaussianBlur(c2,(0,0),1.2); c2=np.clip(c2*1.6-bl*.6,0,255)
  x=int(x-nw/2); y=int(y-nh/2); X0,Y0=max(x,0),max(y,0); X1,Y1=min(x+nw,dst.shape[1]),min(y+nh,dst.shape[0]); q=a2[Y0-y:Y1-y,X0-x:X1-x,None]; dst[Y0:Y1,X0:X1]=(dst[Y0:Y1,X0:X1]*(1-q)+c2[Y0-y:Y1-y,X0-x:X1-x]*q).astype(np.uint8)
def title(img,n,x,y,w):
  p=Image.fromarray(img[...,::-1]).convert('RGBA'); t=Image.open(f'out/{n}.png'); t=t.resize((w,round(t.height*w/t.width)),Image.LANCZOS); p.alpha_composite(t,(x,y)); return p.convert('RGB')
def save(img,n,size,tl):
  i=cv2.resize(img,size,interpolation=cv2.INTER_AREA if img.shape[1]>=size[0] else cv2.INTER_CUBIC); Image.fromarray(i[...,::-1]).save(f'out/{n}-no-title.png'); title(i,*tl).save(f'out/{n}.png')
L1=bg.copy(); put(L1,'yellow',1765,806,1.12); put(L1,'blue',1672,556,1.22,4); put(L1,'green',1310,646,1.42); save(L1,'cover-landscape',(1920,1080),('snow-squad-title',1140,34,720))
T=900; P=taller(T); Q=P.copy(); put(P,'yellow',1172,T+915,.95); put(P,'blue',1190,T+600,1.02,6); put(P,'green',1140,T+205,.9)
top=T+1080-1935; save(P[top:,14:1304],'cover-portrait',(800,1200),('snow-squad-title',34,44,732))
put(Q,'yellow',1180,T+860,.85); put(Q,'blue',1190,T+600,1.02,6); put(Q,'green',1140,T+205,.9); y0=T-292; save(Q[y0:y0+1290,14:1304],'cover-square',(800,800),('snow-squad-title-one-line',14,14,772))

save(P[top:,14:1304],'cover-clip',(1080,1620),('snow-squad-title',46,59,988))      # the portrait clip opens on this
