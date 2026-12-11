import numpy as np, base64, json, io
from PIL import Image
d=np.load('mesh.npz'); P=d['P'].astype(np.float64); UV=d['UV']; N=d['N']; I=d['I']
S=0.68                      # model units -> game units
FEET=-0.5687; ZF=0.56; ZH=-0.08; SPY=0.06; Z0=(ZF+ZH)/2
HC=np.array([0.32,0.78])    # head centre (y,z)
x,y,z=P[:,0],P[:,1],P[:,2]
n=len(P)
NB=25  # 0 head, 1-3 spine, 4-10 tail, 11.. legs (upper,lower,foot)x4 [FL,FR,HL,HR], 23 earL(+x), 24 earR(-x)
Wt=np.zeros((n,NB))
ss=lambda a,b,v: np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
# --- spine hats
L=(ZF-ZH)/3; c=[ZF-L*(j+0.5) for j in range(3)]
sp=np.zeros((n,3))
sp[:,0]=np.where(z>=c[0],1,np.clip((z-c[1])/(c[0]-c[1]),0,1))
sp[:,2]=np.where(z<=c[2],1,np.clip((c[1]-z)/(c[1]-c[2]),0,1))
sp[:,1]=1-sp[:,0]-sp[:,2]; sp=np.clip(sp,0,1)
# --- head / neck
dv=HC-np.array([SPY,ZF]); t=((y-SPY)*dv[0]+(z-ZF)*dv[1])/(dv@dv)
wh=ss(0.42,0.8,t)
# --- ears
EB=0.46
we=np.where((z>0.6)&(np.abs(x)>0.045),ss(EB,EB+0.05,y),0)
# --- tail
TL=(ZH-(-0.952))/7
istail=(z<-0.215)&(y>0.05)
tw=np.zeros((n,7)); tc=[ZH-TL*(i+0.5) for i in range(7)]
for i in range(7):
    lo=tc[i+1] if i<6 else -9; hi=tc[i-1] if i>0 else 9
    a=np.where(z>=tc[i], (1 if i==0 else np.clip((hi-z)/(hi-tc[i]),0,1)), (1 if i==6 else np.clip((z-lo)/(tc[i]-lo),0,1)))
    tw[:,i]=a
tw/=tw.sum(1,keepdims=True)
troot=1-ss(0.2,0.3,-z)        # 1 at z=-0.2 -> 0 at z=-0.3 : share with spine seg 2
# --- legs
HIPY=SPY-0.025/S
front=z>0.25
incol=np.where(front,(z>0.47)&(z<0.70),(z>-0.23)&(z<0.09))&(np.abs(x)>0.04)
below=y<-0.14
legc=(incol|below)&(~istail)&(t<0.42)
wl=np.where(legc, np.where(below,1,ss(0,1,(HIPY-y)/0.13)),0)
wl=np.where(legc&below, np.maximum(wl, 1), wl)
KY=FEET+(HIPY-FEET)*0.5       # knee height in rest pose (approx; runtime bind decides the pivot)
wlo=ss(KY+0.05,KY-0.05,y)     # lower-bone share
PAW=FEET+0.10
wf=ss(PAW+0.05,PAW,y)         # foot share
for i in range(n):
    if istail[i]:
        r=troot[i]; Wt[i,4:11]=tw[i]*(1-r); Wt[i,3]=r; continue
    w_leg=wl[i]; rest=1-w_leg
    if w_leg>0:
        k=(0 if front[i] else 2)+(0 if x[i]>0 else 1); b=11+3*k
        f=wf[i]; lo=wlo[i]*(1-f); up=(1-wlo[i])*(1-f)
        Wt[i,b]=w_leg*up; Wt[i,b+1]=w_leg*lo; Wt[i,b+2]=w_leg*f
    if rest>0:
        h=wh[i]; e=we[i]*h
        Wt[i,0]+=rest*(h-e)
        if e>0: Wt[i,23 if x[i]>0 else 24]+=rest*e
        Wt[i,1:4]+=rest*(1-h)*sp[i]
Wt/=Wt.sum(1,keepdims=True)
# top 4
idx=np.argsort(-Wt,1)[:,:4]; w4=np.take_along_axis(Wt,idx,1); w4/=w4.sum(1,keepdims=True)
print('max influences used',(Wt>0.001).sum(1).max(), 'bone coverage',[(int((idx[:,0]==b).sum())) for b in range(NB)])
w8=np.round(w4*255).astype(np.uint8)
# positions in game rest frame
G=np.stack([x*S,(y-FEET)*S,(z-Z0)*S],1)
lo=G.min(0); hi=G.max(0); q=np.round((G-lo)/(hi-lo)*65535).astype(np.uint16)
n8=np.clip(np.round(N*127),-127,127).astype(np.int8)
uv16=np.round(np.clip(UV,0,1)*65535).astype(np.uint16)
i16=I.astype(np.uint16)
im=Image.open('tex0.png').convert('RGB').resize((1024,1024),Image.LANCZOS); im=Image.fromarray((np.clip((np.asarray(im)/255.)**0.7*1.08,0,1)*255).astype(np.uint8)); bio=io.BytesIO(); im.save(bio,'JPEG',quality=84); jpg=bio.getvalue()
b64=lambda a: base64.b64encode(a.tobytes() if hasattr(a,'tobytes') else a).decode()
r=lambda v: round(float(v),4)
dims=dict(scale=S, link=r(L*S), chestLead=r((ZF-Z0)*S), standH=r((SPY-FEET)*S),
  hipWidthF=r(0.076*S), hipWidthH=r(0.087*S), footFwdF=r((0.60-ZF)*S), footFwdH=r((-0.115-ZH)*S),
  legLen=r((HIPY-FEET)*S), tailLink=r(TL*S), headReach=r((HC[1]-ZF)*S), headLift=r((HC[0]-SPY)*S),
  earPivot=[r(0.1*S), r((EB-HC[0])*S), r((0.76-HC[1])*S)], mouth=[0, r((0.235-HC[0])*S), r((0.95-HC[1])*S)])
out=dict(n=n, lo=[r(v) for v in lo], hi=[r(v) for v in hi], dims=dims, pos=b64(q), nrm=b64(n8), uv=b64(uv16), idx=b64(i16), si=b64(idx.astype(np.uint8)), sw=b64(w8), tex='data:image/jpeg;base64,'+base64.b64encode(jpg).decode())
js='window.CAT_MODEL='+json.dumps(out,separators=(',',':'))+';'
open('cat_model.js','w').write(js)
print(json.dumps(dims)); print('jpg',len(jpg),'js bytes',len(js))
np.savez('weights.npz',G=G,idx=idx,w4=w4)
