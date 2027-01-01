import numpy as np, pickle, io, sys
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter
from build import *
TEX = 1024; SS = 2; S = TEX*SS; RS = pickle.load(open('rs.pkl','rb')); FN = {n:fn for n,fn,*_ in PARTS}
rgb = lambda h: np.array([h>>16&255,h>>8&255,h&255],'f4')/255
BL,NV,WH,OR,BK,CH,GY = map(rgb,(0x1f52d8,0x10204e,0xf1f1ec,0xf26a1f,0x17181c,0x343841,0x9a9ea6))
def font(z): return ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf',z)
def decal(txt,sk=0,w=1024,h=256,z=200):
    im = Image.new('L',(w,h),0); d = ImageDraw.Draw(im); d.text((w/2,h/2),txt,255,font(z),anchor='mm'); im = im.transform((w,h),Image.AFFINE,(1,sk,-sk*h/2,0,1,0),Image.BICUBIC); return np.array(im,'f4')/255
T42,TSN,TS2 = decal('42',.18,640,512,470),decal('SKINNY RIDGE',.18,1500,256,190),decal('SR',.18,400,256,210)
def put(im,u,v,cx,cy,w,h): # u right, v up; returns coverage
    H,Wd = im.shape; x = ((u-cx)/w+.5)*Wd; y = (.5-(v-cy)/h)*H; ok = (x>=0)&(x<Wd-1)&(y>=0)&(y<H-1); o = np.zeros(u.shape,'f4'); o[ok] = im[y[ok].astype(int),x[ok].astype(int)]; return o
mixc = lambda c,k,t: c*(1-k[...,None])+np.asarray(t,'f4')*k[...,None]
ln = lambda d,w,e=.0008: 1-ss(w-e,w+e,np.abs(d))
st = lambda d,e=.0009: ss(-e,e,d)
def paint(n,p,N):
    x,y,z = p[...,0],p[...,1],p[...,2]; ax = np.abs(x); c = np.zeros(p.shape,'f4'); q = p.copy(); q[...,0] = ax; back = ss(.0,.15,-N[...,2]); front = ss(.0,.15,N[...,2]); seam = lambda c,d: mixc(mixc(c,ln(d,.0016)*.45,[0,0,0]),ln(d-.0042,.0006)*.3,[1,1,1])
    if n == 'jersey':
        c[:] = BL; tu,tl = along(q,V(.15,1.432,-.004),EL),along(q,EL,WR); arm = st(.0,1)*0+ss(-.004,.004,ax-.163-.26*np.maximum(0,1.42-y)); L1 = .24; a = arm*(tl<=0)*(1); s = np.where(tl>0,1+tl,np.clip(tu,0,1))*arm
        yoke = st(y-1.392-.10*ax+.0*z); pan = ss(.72,.80,np.abs(N[...,0]))*(1-arm)*st(1.36-y)*(ax>.12); c = mixc(c,pan,NV)
        for k,(w,cc) in enumerate(((.022,OR),(.016,WH))): c = mixc(c, st(y-1.392-.10*ax+.016+.020*k)*(1-st(y-1.392-.10*ax+.016+.020*k-w*.62))*(1-arm), cc)
        c = mixc(c,yoke*(1-arm),WH); c = mixc(c,arm,BL); c = mixc(c,arm*st(.42-s,.004),WH); slash = s+.07*np.sin(np.arctan2(N[...,2],N[...,0]*np.sign(x)+N[...,1]))
        for a0,b0,cc in ((.42,.50,OR),(.53,.57,WH),(.60,.64,NV),(1.10,1.50,NV),(1.16,1.20,OR),(1.24,1.44,BL)): c = mixc(c,arm*st(slash-a0,.004)*st(b0-slash,.004),cc)
        c = mixc(c,st(tl-.895,.004)*arm,BK); c = mixc(c,(1-st(y-.877-.012*np.cos(np.arctan2(z,x)*2)))*(1-arm),NV); c = mixc(c,ln(y-.889-.012*np.cos(np.arctan2(z,x)*2),.0035)*(1-arm),OR)
        g = (1-ss(.90,1.06,y))*(1-arm); ht = ss(.0,.35,g*1.15-np.abs((((x+y)*58)%1)-.5)-np.abs((((x-y)*58)%1)-.5)*.9); c = mixc(c,ht*.75*(1-pan),NV)
        for u,f,cy,w in ((-x,back,1.215,.262),(x,front,1.19,.18)):
            o = np.maximum.reduce([put(T42,u+dx,y+dy,0,cy,w,w*.8) for dx,dy in ((.005,0),(-.005,0),(0,.005),(0,-.005),(.0035,.0035),(-.0035,-.0035),(.0035,-.0035),(-.0035,.0035))]); c = mixc(c,o*f*(1-arm),NV); c = mixc(c,put(T42,u,y,0,cy,w,w*.8)*f*(1-arm),WH)
        c = mixc(c,put(TSN,-x,y,0,1.423,.235,.040)*back*(1-arm),NV); c = mixc(c,put(TSN,x,y,0,1.345,.20,.034)*front*(1-arm),WH); c = seam(c,y-1.392-.10*ax+arm); c = mixc(c,ss(1.505,1.512,y)*(1-arm),NV)
    elif n == 'shorts':
        c[:] = CH; a,b = V(.086,.93,-.008),V(.126,.628,.010); t = along(q,a,b); o = np.arctan2(z-.0,ax-.105); sd = st(.62-np.abs(o)-.25*(1-t),.02); c = mixc(c,sd,BL); c = mixc(c,ln(.62-np.abs(o)-.25*(1-t),.035,.01),OR); dia = st(t*.9+.35*o-.55,.01)*sd; c = mixc(c,dia,NV)
        u = np.where(x>0,o,-o)*.11; c = mixc(c,put(TS2,np.where(x>0,-1,1)*(z-.0),y,0,.775,.085,.055)*st(np.abs(N[...,0])-.55,.02),WH); c = mixc(c,put(TSN,x-.0,y,-.098,.735,.095,.016)*(x<0)*front,WH); hem = (q-b)@((b-a)/np.linalg.norm(b-a)); c = seam(c,hem+.014); c = seam(c,np.abs(o)-1.5); c = mixc(c,st(y-.895,.002),BK)
        ins = ss(-.004,.004,hem-.002)*(N@((b-a)/np.linalg.norm(b-a))>.8); c = mixc(c,ins*1.,[.03,.03,.035])
    elif n == 'waist': c[:] = BK
    elif n == 'leg':
        c[:] = rgb(0x1c1d23); o = np.arctan2(z-.0,x-np.interp(y,[.1,.4,.57,.7],[.175,.148,.13,.12])); k = ln(o+.1,.30,.03)*(y<.46); c = mixc(c,k,rgb(0x3a3e49)); c = mixc(c,ln(o+.1,.05,.02)*(y<.45)*(y>.27),OR); kn = ss(.462,.466,y); c = mixc(c,kn,rgb(0x121317)); hexa = (np.sin(y*520)*np.sin(o*26)>.3); c = c*(1+.35*(hexa&(kn>.5)))[...,None]
        for yy in (.492,.655): c = mixc(c,ln(y-yy,.011),rgb(0x2b2e36)); c = mixc(c,put(TSN,o*.06*-1,y,-.10,yy,.07,.012),WH)
        c = mixc(c,1-st(y-.268),WH); c = mixc(c,ln(y-.243,.006),BL); c = mixc(c,ln(y-.226,.004),OR)
    elif n == 'guard':
        c[:] = rgb(0xdcdedf); cx = np.abs(x-np.interp(y,[.33,.57,.65],[.160,.133,.130])); c = mixc(c,ln(y-.507-.25*cx,.005),BK); c = mixc(c,ln(y-.455+.35*cx,.0035),BK); c = mixc(c,ln(y-.405+.35*cx,.0035),BK); c = mixc(c,st(y-.545-.5*cx)*st(.568+.5*cx-y),OR); c = mixc(c,st(.030-z+.0,.004)*.8,BK); c = mixc(c,st(-N[...,2]-.1,.1),BK)
    elif n == 'shoe':
        c[:] = rgb(0x23262e); c = mixc(c,st(y-.0165)*(y<.034)*1.,rgb(0xe9e5da)); c = mixc(c,1-st(y-.0185),rgb(0xc07a3c)); up = st(y-.034); lx = x-.177; c = mixc(c,up*st(z-.136,.0012),rgb(0x3b404c)); w1 = z+.45*(y-.03); c = mixc(c,up*ln(w1-.045,.012)*(np.abs(N[...,0])>.45),WH); c = mixc(c,up*ln(w1-.014,.006)*(np.abs(N[...,0])>.45),OR); c = mixc(c,up*(z<-.045)*(y<.085)*1.,BL)
        lc = np.minimum.reduce([box(rot(p,V(.177,ty,zz),'x',.42),(.0245,.0042,.0052),.0035) for ty,zz in ((.127,.040),(.115,.060),(.102,.080),(.090,.100))]); c = mixc(c,1-st(lc-.0008),WH); c = mixc(c,st(y-.126,.002)*(z<.03),rgb(0x15161a))
    elif n == 'glove':
        c[:] = rgb(0x1d1f25); bk = ss(-.25,.1,-N[...,2]); axx = (WR-EL)/np.linalg.norm(WR-EL); s = (p-WR)@axx; c = mixc(c,(1-bk),rgb(0x4a4d55)); c = mixc(c,bk*st(s-.018,.003)*st(.062-s,.003),BL); c = mixc(c,bk*ln(s-.066,.0035),WH)
        for f,_ in FG: a = B['LeftHand'+f+'1']; r = np.linalg.norm((p-a-V(-.003,.003,-.012))*V(1,1,.6),axis=-1); c = mixc(c,bk*(1-st(r-.0095)),OR); b2 = B['LeftHand'+f+'2']; c = mixc(c,bk*ln((p-b2)@axx,.0022),GY)
        c = mixc(c,ln(s+.006,.0098),BK); c = mixc(c,ln(s+.006,.0050)*bk,WH)
    elif n == 'helmet':
        sb = shellBase(p); c[:] = WH; pz = z; w = y-1.70; s1 = y-(1.735+.55*(z+.02)); c = mixc(c,st(s1)*st(.060-s1)*(ax>.03)*st(1.852-y,.004),BL); c = mixc(c,ln(s1-.070,.0055)*(ax>.03),OR); c = mixc(c,ln(s1+.008,.0035)*(ax>.03),NV); c = mixc(c,1-st(ax-.018),NV); c = mixc(c,ln(ax-.024,.0022),OR)
        low = 1.632-.10*np.maximum(0,-z-.02); c = mixc(c,1-st(y-low-.0*z+.35*np.maximum(0,z-.05)*0),NV); c = mixc(c,ln(y-low,.0030),OR); c = mixc(c,put(TSN,np.where(x>0,-1,1)*(z-.085),y,0,1.607,.120,.021)*(ax>.05),WH); pass
        chin = (z>.135)*st(.030-ax,.002)*1.; c = mixc(c,chin*ln(y-1.600,.011),BK); ins = st(-.013-sb,.002)*(z<.10); c = mixc(c,ins,[.045,.045,.05]); e = np.sqrt((x/.119)**2+((z-.002)/.212)**2)-1; c = mixc(c,st(-.045-e,.01)*(z>.06)*(y<1.66)*(sb>-.012),[.06,.06,.065])
        ey = (np.abs(sb+.004)<.0075)*0; c = c
    elif n == 'peak':
        und = st(-N[...,1],.15); c[:] = WH; w = np.interp(z,[.0,.06,.12,.22,.295],[.100,.114,.112,.100,.078]); c = mixc(c,st(ax-.030+.05*(z-.1)),BL); c = mixc(c,ln(ax-.030+.05*(z-.1),.0030),OR); c = mixc(c,st(ax-w+.010),NV); c = mixc(c,st(z-.276+1.6*x*x),OR); c = mixc(c,und,[.08,.085,.10]); c = mixc(c,(ax>.1)*(z<.10)*(y<1.80)*1.,BK)
    elif n == 'frame': c[:] = OR; c = mixc(c,st(.098-np.sqrt(x*x+(z+.01)**2)*.0-ax*0-1,1)*0,BK); rr = np.sqrt((x/1.02)**2+(z+.010)**2)-.136; c = mixc(c,st(-.002-rr,.002),BK); c = mixc(c,put(TSN,x,y,0,1.7375,.07,.0095)*front,WH); c = mixc(c,ln(y-1.697,.02)*(ax>.094),WH)
    elif n == 'lens':
        t = np.clip((y-1.655)/.08+.25*x/.1,0,1)[...,None]; c = (rgb(0xff8a1c)*(1-t)+rgb(0x6a2cc8)*t)*(t<.5)+(rgb(0xb4508a)*0+(rgb(0xff8a1c)*.5+rgb(0x6a2cc8)*.5)*(2-2*t)+rgb(0x1c7fe0)*(2*t-1))*(t>=.5); gl = ln((y-1.70)-.45*(x+.02),.008,.003)*.55+ln((y-1.70)-.45*(x-.012),.003,.002)*.4; c = mixc(c,gl,[1,1,1])
    elif n == 'strap': c[:] = BK; cc = 1.702+.10*np.minimum(0,z-.03)*-.35; c = mixc(c,ln(np.abs(y-cc)-.0165,.0018),OR); c = mixc(c,put(TSN,-x,y,0,1.702+.0066,.150,.026)*back,WH)
    elif n == 'wrap': c[:] = rgb(0xe4441c); an = np.arctan2(x,z); w = (y*1.0+.008*np.sin(an*3)); c = mixc(c,ln(((w*26)%1)-.5,.055,.02),rgb(0xf6e7c8)); c = c*(.93+.07*np.sin(an*210))[...,None]
    elif n == 'face': c[:] = rgb(0x1a1b20); c = mixc(c,(np.abs(y-1.70)<.045)*(z>.05)*1.,rgb(0xb98363))
    # wear: dust low down, a little everywhere
    if n in ('leg','shoe','guard'): k = (1-ss(.02,.42,y))*.38*ss(.42,.72,fbm(p*V(34,26,34))); c = mixc(c,k,rgb(0xa58d6c))
    if n in ('jersey','shorts'): k = .10*ss(.5,.8,fbm(p*V(13,13,13)+9)); c = mixc(c,k,rgb(0x8f7f6a)); c = c*(.965+.07*noise(p*V(420,420,420)))[...,None]
    return c
OUT = np.zeros((S,S,3),'f4'); MASK = np.zeros((S,S),bool); UN = None
def union(p):
    d = np.full(p.shape[:-1],.3,'f4'); q = p.copy(); q[...,0] = np.abs(q[...,0])
    for n,fn,bx,h,tri,mir,sh in PARTS:
        if n in ('lens','face','waist'): continue
        b = np.array(bx); ok = ((q>b[:3]-.05)&(q<b[3:]+.05)).all(-1)
        if ok.any(): d[ok] = np.minimum(d[ok],fn(q[ok] if mir else p[ok]))
    return d
for n,v,nm,uv,F in RS:
    xs,ys,ps,ns = [],[],[],[]
    for f,t in zip(F,uv):
        a = np.stack([t[:,0]*S-.5,(1-t[:,1])*S-.5],1); lo = np.maximum(np.floor(a.min(0)).astype(int)-1,0); hi = np.minimum(np.ceil(a.max(0)).astype(int)+2,S); X,Y = np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); d = (a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
        if abs(d)<1e-9: continue
        l0 = ((a[1,1]-a[2,1])*(X-a[2,0])+(a[2,0]-a[1,0])*(Y-a[2,1]))/d; l1 = ((a[2,1]-a[0,1])*(X-a[2,0])+(a[0,0]-a[2,0])*(Y-a[2,1]))/d; l2 = 1-l0-l1; ok = (l0>-.04)&(l1>-.04)&(l2>-.04)
        if not ok.any(): continue
        l = np.stack([l0[ok],l1[ok],l2[ok]],1); xs.append(X[ok]); ys.append(Y[ok]); ps.append(l@v[f]); ns.append(l@nm[f])
    x,y,p,N = map(np.concatenate,(xs,ys,ps,ns)); p = p.astype('f4'); fn = FN[n]; N = N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6); N = N.astype('f4')
    p = p-N*fn(p)[:,None]*.9; e = .003; g = np.stack([fn(p+V(*(e if k==a else 0 for k in range(3))))-fn(p-V(*(e if k==a else 0 for k in range(3)))) for a in range(3)],-1); g /= np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6)
    c = paint(n,p,g); own = .5*np.clip(fn(p+g*.006)/.006,0,1.2)+.5*np.clip(fn(p+g*.016)/.016,0,1.2); ao = (np.clip(union(p+g*.03)/.03,0,1)*.45+np.clip(union(p+g*.075)/.075,0,1)*.55); lit = .5+.5*np.clip((g*N).sum(1),0,1); sk = (g@V(0,1,0))*.0
    k = np.clip(.42+.58*ao,0,1)*np.clip(.50+.52*own,0,1.06); bump = np.clip(1+((g-N)@V(-.35,.75,.25))*.55,.72,1.28); c = np.clip(c*(k*bump)[:,None],0,1); OUT[y,x] = c; MASK[y,x] = True; print(n,len(x),flush=True)
i = distance_transform_edt(~MASK,return_distances=False,return_indices=True); OUT = OUT[i[0],i[1]]; im = Image.fromarray((OUT*255).round().astype('u1')).resize((TEX,TEX),Image.LANCZOS); im.save('tex.png'); im.save('tex.webp',quality=86,method=6); im.save('tex.jpg',quality=88); import os; print('cover',MASK.mean().round(3),os.path.getsize('tex.webp'),os.path.getsize('tex.jpg'))
