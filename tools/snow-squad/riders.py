"""Builds the Snow Squad riders (both outfits, helmet and beanie) and writes them into snow-squad/index.html.
Needs numpy, scipy, scikit-image, fast-simplification. Run from tools/snow-squad: python3 riders.py"""
import numpy as np, json, base64, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
rng=np.random.RandomState(4)
PAGE='../../snow-squad/index.html'
V=lambda *a:np.array(a,float)
n_=lambda v:v/np.linalg.norm(v)
# ---- skeleton (front is -z). Legs set as wide as a rider stands
import os
BF='riders_bones.json'
B=json.load(open(BF)); ID={b[0]:k for k,b in enumerate(B)}
def setb(n,p): B[ID[n]][2:]=[round(float(q),4) for q in p]
for s,x in (('Left',-1),('Right',1)):
    hip=V(.09*x,.996,0); kn=hip+.4077*n_(V(.19*x,-1,-.05)); ft=kn+.5096*n_(V(.19*x,-1,.055)); d=ft-V(0,.084,0); 
    setb(s+'UpLeg',hip); setb(s+'Leg',kn); setb(s+'Foot',ft); setb(s+'ToeBase',ft+V(0,-.039,-.131))
HS=-.058; setb('Head',V(0,1.717+HS,0))      # the head sits down in the collar
P=lambda n:V(*B[ID[n]][2:])
SOLE=P('LeftFoot')[1]-.084
# ---- noise
G=rng.rand(32,32,32)
def noise(p):
    i=np.floor(p).astype(int); f=p-i; f=f*f*(3-2*f); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                r=r+G[(i[...,0]+a)%32,(i[...,1]+b)%32,(i[...,2]+c)%32]*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r
ridge=lambda p:1-np.abs(2*noise(p)-1)*1.0
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
# a limb: radius profile along a bent line, with folds running round it
def limb(p,pts,rad,folds=None,sq=1.0,seed=0,freq=26.):
    best=None; L=[np.linalg.norm(pts[i+1]-pts[i]) for i in range(len(pts)-1)]; T0=0
    for i in range(len(pts)-1):
        a,b=pts[i],pts[i+1]; u=(b-a)/L[i]; h=np.clip((p-a)@u,0,L[i]); q=p-a-h[...,None]*u; d=np.linalg.norm(q*V(1,1,sq),axis=-1); t=T0+h
        r=np.interp(t,*zip(*rad)); e=d-r; T0+=L[i]
        if best is None: best,tt,qq=e,t,q
        else: m=e<best; best=np.where(m,e,best); tt=np.where(m,t,tt); qq=np.where(m[...,None],q,qq)
    if folds is not None:
        am=np.interp(tt,*zip(*folds)); ang=np.arctan2(qq[...,2],qq[...,0]); c=np.stack([np.cos(ang)*.9+seed*3.1,np.sin(ang)*.9+5,tt*freq+1.3*np.sin(ang*1+seed)+.9*np.sin(ang*2+seed*2)],-1)
        f=ridge(c)**2.2+.35*ridge(c*V(1.6,1.6,2.1)+7)**2; best=best-am*(f-.55)
    return best
def ell(p,c,r): q=(p-c)/r; k=np.linalg.norm(q,axis=-1); k2=np.linalg.norm(q/r,axis=-1); return k*(k-1)/np.maximum(k2,1e-6)
def box(p,c,h,r): q=np.abs(p-c)-h+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
# a trunk: ellipse that changes with height
def trunk(p,prof,folds=0,seed=0,zoff=0):
    y=p[...,1]; ys=[a[0] for a in prof]; rx=np.interp(y,ys,[a[1] for a in prof]); rz=np.interp(y,ys,[a[2] for a in prof]); z=p[...,2]-zoff
    e=3.0 if folds>=0 else 2; k=((np.abs(p[...,0])/rx)**2.5+(np.abs(z)/rz)**2.5)**(1/2.5); d=(k-1)*np.minimum(rx,rz)
    d=np.maximum(d,np.maximum(ys[0]-y,y-ys[-1]))
    if folds>0: 
        c=np.stack([p[...,0]*9+seed,y*7+p[...,0]*9,z*9],-1); d=d-folds*(ridge(c)**2.4-.5)
    return d
S=1
comps={}
def arm(x): s='Left' if x<0 else 'Right'; return [P(s+'Arm'),P(s+'ForeArm'),P(s+'Hand')]
def leg(x): s='Left' if x<0 else 'Right'; return [P(s+'UpLeg'),P(s+'Leg'),P(s+'Foot')]
def both(f): return lambda p:np.minimum(f(p,-1),f(p,1))
# ---- race kit
def r_torso(p): 
    d=trunk(p,[(.93,.150,.112),(1.02,.155,.114),(1.14,.158,.116),(1.30,.186,.128),(1.42,.200,.126),(1.50,.172,.108),(1.555,.100,.096),(1.625,.092,.092)],.006,1)
    return d
def r_arm(p,x): return limb(p,[P('LeftShoulder')*V(-x if x<0 else x and -1,1,1) if 0 else V(.06*x,1.50,0)]+arm(x),[(0,.085),(.13,.088),(.20,.083),(.33,.070),(.40,.066),(.56,.054),(.64,.046)],[(0,0),(.14,.004),(.30,.012),(.40,.013),(.52,.007),(.6,.010),(.64,.002)],1,x+2,30)
comps['race']={}
def r_jacket(p): d=r_torso(p); return smin(smin(d,r_arm(p,-1),.05),r_arm(p,1),.05)
def r_bib(p):
    flare=.012*ss(1.25,1.0,p[...,1]); base=smin(smin(r_torso(p),r_arm(p,-1),.05),r_arm(p,1),.05)-.0165-flare; 
    c=np.stack([p[...,0]*13,p[...,1]*6+p[...,0]*8,p[...,2]*10+3],-1); base=base-.010*(ridge(c)**2.2-.5)*ss(1.42,1.15,p[...,1])
    d=np.abs(base)-.0075; y=p[...,1]; ax=np.abs(p[...,0])
    hole=np.linalg.norm(np.stack([ax-.292,(y-1.405)*.78],-1),axis=-1)-.112; d=smax(d,-hole,.01)
    slit=np.where(y<1.33,ax-.158,-1); d=np.maximum(d,np.where(y<1.33,ax-.168,-1))
    neck=np.linalg.norm(np.stack([ax,(y-1.600)*.95],-1),axis=-1)-.092; d=smax(d,-neck,.01)
    return np.maximum(d,np.maximum(.985-y+.02*np.cos(p[...,0]*14),y-1.575))
def r_trs(p):
    def one(x): return limb(p,leg(x),[(0,.124),(.10,.122),(.22,.112),(.40,.103),(.55,.096),(.74,.092),(.83,.098),(.875,.096)],[(0,.004),(.15,.008),(.32,.013),(.42,.011),(.6,.010),(.74,.016),(.85,.014)],.96,x*2+5,20)
    d=smin(one(-1),one(1),.045); d=smin(d,trunk(p,[(.90,.155,.118),(.98,.172,.126),(1.06,.160,.116)],.005,3),.05); return d
# ---- baggy kit
def b_torso(p): return trunk(p,[(.775,.246,.196),(.86,.240,.188),(1.0,.226,.172),(1.14,.226,.170),(1.30,.236,.172),(1.42,.232,.160),(1.50,.196,.134),(1.575,.118,.112),(1.64,.098,.104)],.017,2,.008)
def b_arm(p,x): return limb(p,[V(.07*x,1.49,.005)]+arm(x),[(0,.115),(.14,.122),(.22,.118),(.34,.110),(.42,.108),(.54,.100),(.595,.082),(.625,.058),(.64,.056)],[(0,.002),(.13,.008),(.26,.024),(.38,.030),(.46,.022),(.56,.030),(.61,.020),(.64,.002)],1,x+4,21)
def b_jacket(p):
    d=smin(smin(b_torso(p),b_arm(p,-1),.07),b_arm(p,1),.07)
    hem=np.abs(p[...,1]-.805); d=d+.010*np.exp(-(hem/.010)**2)        # the drawcord channel
    hol=trunk(p,[(.70,.222,.172),(.90,.205,.155)],0,0,.008); return smax(d,-hol,.012)        # open at the bottom
def b_hood(p):
    q=p-V(0,1.605,.120); q2=q.copy(); a=np.arctan2(p[...,0],p[...,2]+.02); r=np.hypot(p[...,0],p[...,2]+.005)
    ring=np.hypot(r-.128,(p[...,1]-1.592-.030*np.cos(a))*.80)-.040-.022*ss(-.3,1,np.cos(a)); bag=ell(p,V(0,1.535,.190),V(.125,.120,.062))
    d=smin(ring,bag,.05); c=np.stack([a*2.2,p[...,1]*14,r*16],-1); d=d-.016*(ridge(c)**2-.5); return smax(d,-(np.hypot(p[...,0]/.098,(p[...,2]+.005)/.100)-1)*.1,.01)
def b_trs(p):
    def one(x): 
        k=leg(x); k=k[:2]+[k[2]+V(0,-.045,0)]
        return limb(p,k,[(0,.150),(.10,.158),(.22,.156),(.40,.150),(.55,.146),(.74,.143),(.86,.138),(.925,.128)],[(0,.005),(.15,.014),(.30,.026),(.43,.020),(.58,.020),(.70,.036),(.82,.046),(.90,.034),(.925,.01)],.97,x*2+9,17)
    d=smin(one(-1),one(1),.07); d=smin(d,trunk(p,[(.80,.160,.140),(.92,.196,.158),(1.06,.182,.140)],.008,3),.06); return d
# ---- hands, in gloves
def glove(p,x,fat=1.0):
    s='Left' if x<0 else 'Right'; h=P(s+'Hand'); m=P(s+'HandMiddle1'); ax=n_(m-h); d=limb(p,[h-ax*.075,h-ax*.015,h+ax*.03],[(0,.050),(.05,.046),(.10,.030)])
    mid=(P(s+'HandIndex1')+P(s+'HandPinky1'))/2; palm=(p-(h*.45+mid*.55)); u=n_(P(s+'HandIndex1')-P(s+'HandPinky1')); u=u-ax*(u@ax); u=n_(u); w=np.cross(ax,u); q=np.stack([palm@ax,palm@u,palm@w],-1); d=smin(d,box(q,V(0,0,0),V(.050,.046,.023),.022),.02)
    for f,r in(('Index',.0165),('Middle',.0170),('Ring',.0165),('Pinky',.0150)):
        a,b,c=[P(s+'Hand'+f+str(k)) for k in(1,2,3)]; e=c+(c-b)*.85; d=smin(d,limb(p,[a-(b-a)*.3,b,c,e],[(0,r*fat),(.2,r*.92*fat)]),.006)
    a,b,c=[P(s+'HandThumb'+str(k)) for k in(1,2,3)]; return smin(d,limb(p,[a,b,c,c+(c-b)*.7],[(0,.020),(.2,.0165)]),.014)
# ---- boots
def boot(p,x):
    f=P('LeftFoot' if x<0 else 'RightFoot'); q=p-V(f[0],SOLE,f[2]); up=n_(leg(x)[1]-leg(x)[2]); d=limb(p,[f+V(0,-.01,0),f+up*.19],[(0,.066),(.1,.064),(.19,.073)],None,.9)
    d=smin(d,ell(q,V(0,.062,.012),V(.056,.062,.085)),.03); d=smin(d,ell(q,V(0,.050,-.115),V(.056,.050,.090)),.05); d=smin(d,ell(q,V(0,.088,-.040),V(.048,.050,.075)),.04)
    for k in range(4): z=-.10+.028*k; d=d-.004*np.exp(-((q[...,2]-z+ (q[...,1]-.07)*.5)/.008)**2)*ss(.05,.09,q[...,1])
    return smax(d,.016-q[...,1],.006)
def sole(p,x): f=P('LeftFoot' if x<0 else 'RightFoot'); q=p-V(f[0],SOLE,f[2]); e=np.hypot(q[...,0]/.060,np.where(q[...,2]<-.02,(q[...,2]+.02)/.188,(q[...,2]+.02)/.124))-1; d=e*.06; return smax(d,np.abs(q[...,1]-.013)-.014,.005)
# ---- heads
HC=V(0,1.815,.006)
def skull(p): return smin(ell(p,V(0,1.825,.004),V(.088,.108,.106)),ell(p,V(0,1.755,-.030),V(.062,.070,.072)),.05)
def helmet(p):
    o=ell(p,HC+V(0,.012,.006),V(.131,.137,.153)); i=ell(p,HC+V(0,.0,.0),V(.108,.118,.126)); d=smax(o,-i,.006); y=p[...,1]; z=p[...,2]
    face=box(p,V(0,1.752,-.17),V(.30,.112,.145),.05); d=smax(d,-face,.012); d=smax(d,1.718+.055*ss(.02,.12,z)-y,.014)
    for x in(-.055,0,.055):        # vents
        v=np.linalg.norm(np.stack([(p[...,0]-x)/.013,(z+.01)/.060],-1),axis=-1)-1; d=smax(d,-(np.maximum(v*.013,1.90-y)),.006)
    return smin(d,np.maximum(np.hypot((y-1.905-.0)*1.0,0*z)-.004,np.abs(o)-.006)+9,.001)
def beanie(p):
    c=np.stack([np.arctan2(p[...,0],p[...,2])*9.5,p[...,1]*3,p[...,1]*0],-1); rib=.0025*np.cos(np.arctan2(p[...,0],p[...,2])*44)
    d=ell(p,V(0,1.862,.018),V(.106,.100,.122)); d=smin(d,ell(p,V(0,1.925,.055),V(.062,.040,.065)),.06); d=d-.010*(ridge(np.stack([p[...,0]*14,p[...,1]*13,p[...,2]*14],-1))**2-.5)*ss(1.88,1.93,p[...,1])
    d=np.maximum(d,1.845-.030*ss(-.05,.10,p[...,2])-p[...,1]); tl=p[...,1]-1.862+.030*ss(-.05,.10,p[...,2]); cuff=smax(ell(p,V(0,1.840,.008),V(.116,.150,.132)),np.abs(tl)-.030,.012); return smin(d,cuff,.004)-rib
def gogs(p,big=0):
    q=p-V(0,1.795,-.020); d=ell(p,V(0,1.795,-.010),V(.112+big,.100,.137+big)); i=ell(p,V(0,1.795,-.004),V(.100+big,.092,.120+big)); y=q[...,1]+.016*np.exp(-(q[...,0]/.022)**2)*0; x=q[...,0]
    m=box(np.stack([x,y-.020*np.exp(-(x/.020)**2)*(y<0),0*x],-1),V(0,0,0),V(.096,.047,1),.030); return d,i,m,q[...,2]
def frame(p): d,i,m,z=gogs(p); e=smax(np.abs(m+.008)-.0085,np.abs(d-.002)-.012,.004); return np.maximum(e,z+.030)
def lens(p): d,i,m,z=gogs(p); return np.maximum(smax(np.abs(d+.003)-.0065,m+.004,.004),z+.040)
def strap(big): 
    def f(p): o=ell(p,HC+V(0,.012,.006),V(.131,.137,.153)+.006) if big else ell(p,V(0,1.840,.008),V(.121,.155,.137)); return np.maximum(np.maximum(np.abs(o)-.0045,np.abs(p[...,1]-1.800-.055*ss(-.10,.14,p[...,2])-(0 if big else .01))-.019),-p[...,2]-.072)
    return f
def gaiter(p):
    c=np.stack([p[...,0]*16,p[...,1]*17,p[...,2]*13],-1); d=smin(ell(p,V(0,1.755,-.032),V(.073,.072,.082)),limb(p,[V(0,1.60,0),V(0,1.735,-.005)],[(0,.092),(.14,.080)]),.05)-.007*(ridge(c)**2-.5); nose=ell(p,V(0,1.765,-.115),V(.017,.026,.018)); return np.maximum(smin(d,nose,.02),p[...,1]-1.800)
def padding(p): return np.maximum(skull(p)-.004,1.74-p[...,1])
RES=dict(jacket=.0095,bib=.0075,trs=.0100,bjacket=.0105,hood=.0095,btrs=.0110,glove=.0060,boot=.0080,sole=.0080,helmet=.0062,beanie=.0062,frame=.0042,lens=.0050,strap=.0042,gaiter=.0075,pad=.010)
#      name: (sdf, bounds, tris, material)
bb=lambda a,b:(V(*a),V(*b))
dn=lambda f:(lambda p:f(p-V(0,HS,0)))
C={'jacket':(r_jacket,bb((-.66,.90,-.20),(.66,1.66,.20)),3000,7),'bib':(r_bib,bb((-.27,.93,-.24),(.27,1.60,.24)),1900,0),'trs':(r_trs,bb((-.44,.03,-.20),(.44,1.10,.20)),2700,1),
 'bjacket':(b_jacket,bb((-.72,.74,-.27),(.72,1.68,.28)),4700,8),'hood':(b_hood,bb((-.24,1.36,-.22),(.24,1.74,.30)),1100,9),'btrs':(b_trs,bb((-.52,-.05,-.25),(.52,1.10,.25)),3700,1),
 'glove':(both(glove),None,1900,2),'boot':(both(boot),bb((-.40,-.02,-.26),(.40,.34,.14)),1100,2),'sole':(both(sole),bb((-.40,-.02,-.26),(.40,.05,.14)),360,10),
 'helmet':(dn(helmet),bb((-.17,1.59,-.19),(.17,1.99,.20)),1300,3),'beanie':(dn(beanie),bb((-.17,1.66,-.19),(.17,2.03,.20)),1000,11),'frame':(dn(frame),bb((-.14,1.63,-.18),(.14,1.88,.02)),420,12),'lens':(dn(lens),bb((-.14,1.63,-.18),(.14,1.88,.02)),260,4),
 'strap':(dn(strap(1)),bb((-.17,1.63,-.16),(.17,1.94,.20)),360,6),'strapb':(dn(strap(0)),bb((-.17,1.63,-.16),(.17,1.94,.20)),360,6),'gaiter':(dn(gaiter),bb((-.14,1.47,-.16),(.13,1.83,.13)),620,5)}
def mesh(name,f,bd,tris):
    h=RES.get(name,.0042); out=[]
    bds=[bd]
    if name=='glove': bds=[(c-.16,c+.16) for c in(P('LeftHandMiddle1')+V(.03,.03,0),P('RightHandMiddle1')+V(-.03,.03,0))]; bds=[(a*V(1,1,0)+V(0,0,-.07),b*V(1,1,0)+V(0,0,.07)) for a,b in bds]; tris//=2
    for lo,hi in bds:
        n=np.ceil((hi-lo)/h).astype(int)+1; g=np.stack(np.meshgrid(*[lo[k]+h*np.arange(n[k]) for k in range(3)],indexing='ij'),-1); v=np.empty(n)
        for a in range(0,n[0],8): v[a:a+8]=f(g[a:a+8])
        vs,fc,_,_=marching_cubes(v,0,spacing=(h,)*3); vs=vs+lo
        vs2,fc2=fs.simplify(vs.astype(np.float32),fc.astype(np.int32),target_count=min(tris,len(fc)-1),agg=3); out.append((vs2.astype(float),fc2))
    vv=np.concatenate([o[0] for o in out]); k=0; ff=[]
    for o in out: ff.append(o[1]+k); k+=len(o[0])
    return vv,np.concatenate(ff)
def grad(f,p,e=.003):
    g=np.stack([f(p+V(*(e*(k==a) for k in range(3))))-f(p-V(*(e*(k==a) for k in range(3)))) for a in range(3)],-1); return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
# ---- who moves what
def weights(name,p):
    W=np.zeros((len(p),len(B))); y=p[:,1]; x=p[:,0]; z=p[:,2]
    def spine(q,m=1.):
        ys=[(0,ID['Hips']),(1.04,ID['Hips']),(1.16,ID['Spine']),(1.30,ID['Spine1']),(1.43,ID['Spine2']),(9,ID['Spine2'])]
        for a,b in zip(ys,ys[1:]): t=np.clip((q-a[0])/(b[0]-a[0]),0,1); k=(q>=a[0])&(q<b[0]); W[k,a[1]]+=(1-t[k])*(m if np.isscalar(m) else m[k]); W[k,b[1]]+=t[k]*(m if np.isscalar(m) else m[k])
    if name in('jacket','bjacket','bib'):
        big=name=='bjacket'; am=np.zeros(len(p)); 
        if name!='bib':
            T=(b_torso if big else r_torso)(p)
            for s,sx in(('Left',-1),('Right',1)):
                A=(b_arm if big else r_arm)(p,sx); a,b,c=arm(sx); u=n_(b-a); ax=(p-a)@u; w=ss(.05,-.05,A-T)*ss(-.09 if big else -.06,.10 if big else .07,ax)*(x*sx>0); t=ss(-.075,.075,ax-np.linalg.norm(b-a)); W[:,ID[s+'Arm']]+=w*(1-t); W[:,ID[s+'ForeArm']]+=w*t; am+=w
        spine(y,1-am)
        if big:
            lw=(.30+.40*ss(.05,-.12,z))*ss(1.0,.80,y)*(1-am); r=ss(-.10,.10,x); W[:,ID['Hips']]-=np.minimum(W[:,ID['Hips']],lw); W[:,ID['LeftUpLeg']]+=lw*(1-r); W[:,ID['RightUpLeg']]+=lw*r
    elif name in('trs','btrs'):
        r=ss(-.05,.05,x)
        for s,sx,q in(('Left',-1,1-r),('Right',1,r)):
            a,b,c=leg(sx); u=n_(b-a); ax=(p-a)@u; w=ss(-.06,.16,ax)*q; L=np.linalg.norm(b-a); t=ss(-.09,.09,ax-L); k=.45*ss(.22,.06,y)*t; W[:,ID[s+'UpLeg']]+=w*(1-t); W[:,ID[s+'Leg']]+=w*(t-k); W[:,ID[s+'Foot']]+=w*k; W[:,ID['Hips']]+=q-w
    elif name=='glove':
        for s,sx in(('Left',-1),('Right',1)):
            m=x*sx>0; h=P(s+'Hand'); names=[s+'Hand']; D=[]
            for f in('Index','Middle','Ring','Pinky','Thumb'):
                j=[P(s+'Hand'+f+str(k)) for k in(1,2,3)]; j.append(j[2]+(j[2]-j[1]))
                for k in range(3): a,b=j[k],j[k+1]; u=b-a; t=np.clip((p-a)@u/(u@u),0,1); D.append(np.linalg.norm(p-a-t[:,None]*u,axis=1)); names.append(s+'Hand'+f+str(k+1))
            mid=(h+P(s+'HandMiddle1'))/2; u=P(s+'HandMiddle1')-h; t=np.clip((p-h)@u/(u@u),-9,1); D=[np.maximum(0,np.linalg.norm(p-h-t[:,None]*u,axis=1)-.022)*.9]+D; D=np.stack(D,1); w=np.exp(-(D/.007)**1.5)+1e-9; w/=w.sum(1,keepdims=True)
            for k,n in enumerate(names): W[m,ID[n]]+=w[m,k]
    elif name in('boot','sole'): W[x<0,ID['LeftFoot']]=1; W[x>0,ID['RightFoot']]=1
    elif name=='hood': W[:,ID['Spine2']]=.85; W[:,ID['Neck']]=.15
    elif name=='gaiter': t=ss(1.55,1.66,y); W[:,ID['Head']]=t; W[:,ID['Neck']]=(1-t)*.5; W[:,ID['Spine2']]=(1-t)*.5
    else: W[:,ID['Head']]=1
    return np.maximum(W,0)
def loose(name,p):      # how much the wind and the bumps move it
    y=p[:,1]
    if name=='bjacket': return np.clip(.25+.75*ss(1.25,.78,y)*(np.abs(p[:,0])<.3)+.25*(np.abs(p[:,0])>.3),0,1)
    if name=='btrs': return .25+.55*ss(.75,.15,y)
    if name=='hood': return .5+.5*ss(.12,.26,p[:,2])
    if name=='bib': return .2+.6*ss(1.2,.98,y)
    if name=='trs': return .12+.22*ss(.7,.15,y)
    if name=='jacket': return .12+0*y
    return 0*y
KITS={'race':['jacket','bib','trs','glove','boot','sole'],'baggy':['bjacket','hood','btrs','glove','boot','sole'],'lid':['helmet','strap','frame','lens','gaiter'],'hat':['beanie','strapb','frame','lens','gaiter']}
done={}
def part(n):
    if n in done: return done[n]
    f,bd,tr,mat=C[n]; v,t=mesh(n,f,bd,tr); N=grad(f,v,RES.get(n,.0042)*.45); done[n]=(v,t,N,mat); return done[n]
# order the triangles so the index list stays near itself: smaller once zipped
def order(v,t):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import reverse_cuthill_mckee as r
    n=len(v); e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); m=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr(); p=r((m+m.T).tocsr(),symmetric_mode=True); inv=np.empty(n,int); inv[p]=np.arange(n); t=inv[t]; t=np.array([np.roll(q,-q.argmin()) for q in t]); return p,t[np.lexsort((t[:,1],t[:,0]))]
def kit(names):
    allf=[C[n][0] for n in names]; U=lambda p:np.min([f(p) for f in allf],0); A=dict(p=[],n=[],o=[],m=[],l=[],j=[],w=[],i=[]); k=0
    for n in names:
        v,t,N,mat=part(n); p,t=order(v,t); v=v[p]; N=N[p]; ao=np.zeros(len(v))
        for h,w in((.012,.30),(.03,.30),(.06,.28),(.11,.22)): ao+=w*np.clip((h-np.maximum(U(v+N*h),0))/h,0,1)
        W=weights(n,v); q=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,q,1); w/=w.sum(1,keepdims=True); wb=np.round(w*255).astype(int); wb[:,0]+=255-wb.sum(1)
        A['p'].append(np.round(v/2.2*32767).astype('<i2')); A['n'].append(np.round(N*127).astype(np.int8)); A['o'].append(np.round((1-np.clip(ao*.85,0,.85))*255).astype(np.uint8)); A['m'].append(np.full(len(v),mat,np.uint8)); A['l'].append(np.round(loose(n,v)*255).astype(np.uint8)); A['j'].append(q.astype(np.uint8)); A['w'].append(wb.astype(np.uint8)); A['i'].append(t+k); k+=len(v)
    A={a:np.concatenate(b) for a,b in A.items()}; print(names,len(A['p']),'verts',len(A['i']),'tris',file=sys.stderr); return A
def pack(A):
    e=lambda a:base64.b64encode(a.tobytes()).decode(); p=A['p']; dp=np.diff(p,axis=0,prepend=np.zeros((1,3),'<i2')).astype('<i2').T      # differences, planes apart: zips far better
    i=A['i']; hi=np.concatenate([np.diff(i[:,0],prepend=0)[:,None],i[:,1:]-i[:,:1]],1).astype('<i2').T; keep=A['w'][:,:3]
    return {'p':e(np.ascontiguousarray(dp)),'n':e(A['n'].T.copy()),'o':e(A['o']),'m':e(A['m']),'l':e(A['l']),'j':e(A['j'].T.copy()),'w':e(A['w'].T.copy()),'i':e(np.ascontiguousarray(hi))}
if __name__=='__main__':
    import gzip; out={'b':B}; K={k:kit(v) for k,v in KITS.items()}; 
    for k,v in K.items(): out[k]=pack(v)
    s=json.dumps(out,separators=(',',':')); t=open(PAGE).read(); a=t.index('const KIT = '); b=t.index('\n',a); open(PAGE,'w').write(t[:a]+'const KIT = '+s+';'+t[b:]); print(len(s),'bytes, zipped',len(gzip.compress(s.encode())),file=sys.stderr)
