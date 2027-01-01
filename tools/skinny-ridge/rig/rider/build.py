"""The rider, modelled from photographs of downhill racers: full-face helmet with a peak and goggles, loose jersey, baggy shorts, hard knee guards, socks, flat shoes, padded gloves.
Every piece is a solid described by distance (numpy), turned into a mesh, thinned in Blender, unwrapped, painted from its 3D position, and skinned to the 53 bones of BMX-Rider-42.glb.
GLB space: y up, facing +z, his left is +x, metres."""
import numpy as np, json, sys
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
rg = np.random.default_rng(7); LAT = rg.random((32,32,32)).astype('f4')
def noise(p): return map_coordinates(LAT, (p.reshape(-1,3).T) % 32, order=1, mode='grid-wrap').reshape(p.shape[:-1])
def fbm(p): return .65*noise(p)+.35*noise(p*2.07+5)
def ridge(p): return 1-np.abs(2*fbm(p)-1)*1.9
V = lambda *a: np.array(a, 'f4')
ss = lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smin(a,b,k): h = np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
smax = lambda a,b,k: -smin(-a,-b,k)
def cone(p,a,b,ra,rb,sq=None):
    d = b-a; L2 = d@d; q = p-a; t = np.clip((q@d)/L2,0,1); w = q-t[...,None]*d
    if sq is not None: w = w*sq
    return np.sqrt((w*w).sum(-1))-(ra+(rb-ra)*t)
def along(p,a,b): d = b-a; return ((p-a)@d)/(d@d)
def ell(p,c,r): q = (p-c)/r; k0 = np.sqrt((q*q).sum(-1)); k1 = np.sqrt(((q/r)**2).sum(-1)); return k0*(k0-1)/np.maximum(k1,1e-6)
def rot(p,c,ax,an): # turn points about c
    q = p-c; s,co = np.sin(an),np.cos(an); i,j = {'x':(1,2),'y':(2,0),'z':(0,1)}[ax]; o = q.copy(); o[...,i] = co*q[...,i]+s*q[...,j]; o[...,j] = -s*q[...,i]+co*q[...,j]; return o
def box(q,h,r=0): d = np.abs(q)-(np.array(h)-r); return np.sqrt((np.maximum(d,0)**2).sum(-1))+np.minimum(d.max(-1),0)-r
mx = lambda p: p*V(-1,1,1)
B = {n:V(*x) for n,_,x in json.load(open('/home/claude/rider/bones.json'))}; BN = [n for n,_,_ in json.load(open('/home/claude/rider/bones.json'))]
SH,EL,WR = B['LeftArm'],B['LeftForeArm'],B['LeftHand']; HP,KN,AN = B['LeftUpLeg'],B['LeftLeg'],B['LeftFoot']

# ---------- cloth ----------
def prof(y, t): ys = [q[0] for q in t]; return [np.interp(y,ys,[q[i] for q in t]) for i in (1,2,3)]
def sleeveFold(p,a,b,f,tw,sd):
    t = along(p,a,b); d = b-a; L = np.sqrt(d@d); q = p-a-t[...,None]*d; u = np.cross(d/L,V(0,0,1)); an = np.arctan2(q@V(0,0,1), q@u); return ridge(np.stack([t*L*f+np.sin(an)*tw, np.cos(an)*.9+sd, np.sin(an)*.9+t*2],-1))
def jersey(p):
    x,y,z = p[...,0],p[...,1],p[...,2]; a,b,c = prof(y,[(.80,.200,.166,-.012),(.90,.196,.160,-.010),(1.02,.182,.142,-.004),(1.14,.180,.133,.002),(1.28,.196,.136,0),(1.38,.190,.126,-.006),(1.45,.145,.104,-.012),(1.51,.088,.084,-.006),(1.56,.072,.078,0)])
    pw = 2.35; body = ((np.abs(x/a)**pw+np.abs((z-c)/b)**pw)**(1/pw)-1)*np.minimum(a,b)
    f = ridge(np.stack([x*7+y*3.2, y*11-np.abs(x)*9, z*5],-1)); g = ridge(np.stack([x*4+1.5, y*19, z*7+3],-1)); low = 1-ss(.98,1.14,y); arm = ss(.10,.18,np.abs(x))*ss(1.2,1.36,y)
    body = body-.0125*(f-.35)*(.45+.55*low+.6*arm)-.0115*(g-.3)*low
    q = p.copy(); q[...,0] = np.abs(x); sg = np.where(x>0,0,9.)
    s0 = V(.150,1.432,-.004); u = cone(q,s0,EL,.088,.066); e = ss(.55,1.,along(q,s0,EL)); u = u-.0125*(sleeveFold(q,s0,EL,20,.7,sg)-.3)*(.35+.65*e)
    l = cone(q,EL,WR,.066,.0405); k = along(q,EL,WR); l = l-.0120*(sleeveFold(q,EL,WR,24,.8,3+sg)-.3)*(1-.55*ss(.5,1.,k))
    d = smin(body, smin(u,l,.03), .055)
    wr = (q-(EL+(WR-EL)*.985))@((WR-EL)/np.linalg.norm(WR-EL)); cuff = cone(q,EL+(WR-EL)*.90,EL+(WR-EL)*.985,.0425,.0405); d = smin(d,cuff,.008); d = np.maximum(d, wr)
    hem = .855+.018*np.cos(np.arctan2(z,x)*2)-.012*(z<0)*np.minimum(1,-z*9); d = smax(d, hem-y, .006); d = smin(d, smax(np.abs(y-hem-.012)-.011, body-.0022, .004), .004)
    col = smax(cone(p,V(0,1.505,-.012),V(0,1.56,.002),.085,.076), (y-1.535)-z*.16, .008); return smin(d,col,.01)
def shorts(p):
    x,y,z = p[...,0],p[...,1],p[...,2]; q = p.copy(); q[...,0] = np.abs(x); sg = np.where(x>0,0,7.)
    pel = ell(p,V(0,.955,-.012),V(.172,.125,.142)); a = V(.086,.93,-.008); b = V(.126,.628,.010); t = along(q,a,b); th = cone(q,a,b,.112,.104,V(1,1,.94))
    f = ridge(np.stack([x*6+sg, y*15-np.abs(x)*8+z*7, z*7+2],-1)); g = ridge(np.stack([np.arctan2(z,q[...,0]-.11)*1.1+sg, y*5, sg+z*0],-1)); d = smin(pel,th,.05)-.0125*(f-.35)*(.5+.5*ss(.1,.6,t))-.009*(g-.35)*ss(.45,1,t)
    n = (b-a)/np.linalg.norm(b-a); d = smax(d,(q-b)@n-.018+.02*(z<0)*np.minimum(1,-z*12),.006); cr = smax(x*0+.006-np.abs(x), y-.86, .02)*-1
    d = smax(d, -smax(np.abs(x)-.004, y-.845, .012), .012); d = d+.034*ss(.845,.905,y); return smax(d, y-.99, .01)
def waist(p): return smax(ell(p,V(0,1.0,-.006),V(.158,.12,.120)), np.abs(p[...,1]-.99)-.055,.01)

# ---------- legs ----------
def leg(p):
    q = p; d = smin(cone(q,V(.118,.72,.012),KN+V(0,.01,.004),.066,.056), cone(q,KN+V(0,-.01,.0),V(.147,.415,-.012),.054,.059,V(1,1,.95)), .04)
    d = smin(d, cone(q,V(.147,.43,-.014),V(.168,.19,.0),.057,.041), .03); d = smin(d, cone(q,V(.167,.22,0),V(.176,.07,-.006),.040,.034), .03)
    y = q[...,1]; sock = (1-ss(.262,.272,y)); rib = np.cos(y*900)*.0006*(y>.235); d = d-.0032*sock-(rib*sock)
    d = d-.0055*ss(.462,.468,y)*(1-ss(.70,.706,y)); st = lambda c,w: np.maximum(0,1-np.abs(y-c)/w)
    return smax(d-.002*(np.minimum(1,2*st(.655,.014))+np.minimum(1,2*st(.492,.014))), y-.72, .004)
def guard(p):
    c = KN+V(.004,.014,.004); cx = p[...,0]-np.interp(p[...,1],[.33,.57,.65],[.160,.133,.130]); y,z = p[...,1],p[...,2]; w = np.interp(y,[.325,.36,.43,.495,.53,.58,.625,.65],[.016,.027,.034,.036,.046,.055,.050,.034])
    k = smin(np.abs(ell(p,c,V(.068,.096,.080)))+0, np.abs(ell(p,c,V(.068,.096,.080))), .001); leg0 = cone(p,V(.137,.53,.016),V(.160,.325,.012),.056,.043,V(.95,1,1)); sh = np.where(y>.505, ell(p,c,V(.068,.096,.080)), leg0); bl = ss(.47,.535,y); s = ell(p,c,V(.068,.096,.080))*bl+leg0*(1-bl)
    d = smax(np.abs(s)-.0060, np.abs(cx)-w, .008); d = smax(d, np.maximum(.328-y,y-.650), .012); d = smax(d, .022-z, .008)
    d = d-.0040*np.maximum(0,1-np.abs(cx)/.009)*(y<.50)-.0042*np.exp(-((np.abs(cx)-.024)/.006)**2)*ss(.52,.55,y)*(1-ss(.61,.63,y)); cut = lambda q,ww: np.maximum(0,1-np.abs(q)/ww)
    return d+.0050*cut(y-.507-.25*np.abs(cx),.005)+.0035*cut(y-.455+.35*np.abs(cx),.004)+.0035*cut(y-.405+.35*np.abs(cx),.004)
def shoe(p):
    x,y,z = p[...,0]-.177,p[...,1],p[...,2]; w = np.interp(z,[-.085,-.05,.0,.06,.12,.17,.212],[.032,.041,.042,.044,.050,.044,.018]); cx = np.interp(z,[-.08,.05,.14,.21],[0,.002,.0,-.012])
    o = np.maximum(np.abs(x-cx)-w, np.maximum(-.084-z, z-.212)); out = smax(np.abs(x-cx)-w, np.maximum(-.084-z,z-.212), .05); sole = smax(out, np.abs(y-.016)-.016-.004*ss(.12,.21,z), .007); sole = sole+.0022*(np.abs(y-.0165)<.0022)
    sole = sole+.003*((np.sin(z*260)*np.sin(x*260)>0.1)&(y<.004))
    top = np.interp(z,[-.09,-.06,.0,.035,.08,.13,.18,.215],[.120,.132,.132,.122,.092,.072,.062,.040]); up = smax(smax(np.abs(x-cx)-w+.003+.07*np.maximum(0,y-.05), np.maximum(-.080-z,z-.206),.045), y-top, .030); up = smax(up, .024-y, .004)
    toe = (z>.135)*.0022+.0018*(z<-.045)*(y<.085); up = up-toe; tongue = box(rot(p,V(.177,.118,.036),'x',.62),(.021,.040,.007),.006)
    lace = np.minimum.reduce([box(rot(p,V(.177,top_y,zz),'x',.42),(.024,.0036,.0046),.0035) for top_y,zz in ((.127,.040),(.115,.060),(.102,.080),(.090,.100))]); col = np.maximum(smax(cone(p,V(.177,.10,-.008),V(.176,.137,-.008),.048,.047), y-.137,.008), .09-y)
    d = smin(up,col,.016); d = smax(d, -cone(p,V(.177,.13,-.006),V(.177,.2,-.006),.037,.037), .004); return np.minimum(np.minimum(smin(d,tongue,.006),lace),sole)

# ---------- gloves ----------
FG = [('Index',.0128),('Middle',.0132),('Ring',.0126),('Pinky',.0112)]
def glove(p):
    d = None; n = V(0,0,1)
    k = [B['LeftHand'+f+'1'] for f,_ in FG]
    for f,r in FG:
        a,b,c = [B['LeftHand'+f+i] for i in '123']; e = c+(c-b)*.95; s = smin(cone(p,a,b,r+.001,r),cone(p,b,c,r,r*.95),.006); s = smin(s,cone(p,c,e,r*.95,r*.82),.005); s = s-.0016*np.exp(-((along(p,a,b)-.35)/.16)**2); d = s if d is None else np.minimum(d,s)
    palm = None
    for a in k:
        s = cone(p,WR+(a-WR)*.22,WR+(a-WR)*.98,.0195,.0158); palm = s if palm is None else smin(palm,s,.014)
    a,b,c = [B['LeftHandThumb'+i] for i in '123']; e = c+(c-b)*1.0; w = WR+V(.018,.0,.006); th = smin(cone(p,w,a,.021,.0165),smin(cone(p,a,b,.0165,.0142),smin(cone(p,b,c,.0142,.0135),cone(p,c,e,.0135,.0115),.005),.006),.014)
    d = smin(smin(d,palm,.007),th,.012); ax = (WR-EL)/np.linalg.norm(WR-EL); cu = cone(p,WR-ax*.030,WR+ax*.016,.0345,.029); cu = smax(cu,-((p-(WR-ax*.030))@ax),.004); d = smin(d,cu,.012)
    strap = np.abs((p-(WR-ax*.006))@ax)-.0095; d = smin(d, smax(cu-.0028,strap,.003), .002)
    for a,(f,r) in zip(k,FG): d = smin(d, ell(p,a+V(.0,.0,-.0)+V(-.006,.006,0)*.5+V(0,0,-.0125),V(.0115,.0115,.0075)), .004)   # knuckle pads on the back of the hand
    return d

# ---------- head ----------
HC = V(0,1.716,-.004)
def shellBase(p): 
    q = p.copy(); return smin(ell(q,HC+V(0,.010,-.004),V(.129,.146,.158)), ell(q,HC+V(0,-.075,-.014),V(.117,.098,.136)), .05)
def helmet(p):
    x,y,z = p[...,0],p[...,1],p[...,2]; ax = np.abs(x); q = p.copy(); q[...,0] = ax; d = shellBase(p)
    rid = np.exp(-((ax-.040-.10*np.maximum(0,z+.02))/.010)**2)*ss(1.76,1.80,y); d = d-.0055*rid+.003*np.exp(-(ax/.018)**2)*ss(1.78,1.83,y)
    side = np.exp(-((y-1.748+.22*(z+.06))/.009)**2)*ss(.07,.10,ax); d = d+.0035*side
    e = (np.sqrt((x/.119)**2+((z-.002)/.212)**2)-1)*np.sqrt(x*x+(z-.002)**2+1e-6)/np.sqrt((x/.119)**2+((z-.002)/.212)**2+1e-6); yc = 1.606+.022*(1-ss(.02,.16,z)); yy = y-yc; hh = .031+.012*(1-ss(.03,.15,z))
    cb = np.sqrt(np.maximum(np.abs(e)-.006+.10*np.maximum(0,yy),0)**2+np.maximum(np.abs(yy)-hh+.011,0)**2)-.0135; cb = cb-.004*np.exp(-((yy+.006)/.007)**2)*ss(.05,.10,z)-.006*np.exp(-(x/.022)**2)*(z>.1)*np.exp(-(yy/.022)**2); cb = smax(cb, .0-z, .03); d = smin(d,cb,.020)
    d = smax(d, 1.562+.05*np.maximum(0,-z)-.25*np.maximum(0,z-.06)*.3-y, .012)
    eye = smax(smax(np.abs(y-1.694-.02*(z-.1))-.053+.10*np.maximum(0,ax-.065), ax-.112+.10*np.abs(y-1.70), .018), .030-z, .012); d = smax(d,-eye,.010)
    inner = ell(p,HC+V(0,-.012,.004),V(.108,.124,.132)); inner = smin(inner, cone(p,V(0,1.50,.0),V(0,1.66,.0),.083,.10), .03); d = smax(d,-inner,.006); d = smax(d,-smax(smax(-e-.0,e+.014,.001)*1.0, np.abs(y-1.62)-.07,.005)*1.0 if 0 else d*0-1, .0001)
    for c,h,an in ((V(.043,1.602,.196),(.015,.0075,.03),.36),(V(.082,1.606,.150),(.015,.0075,.03),.80)): r = rot(rot(q,c,'y',an),V(0,0,0),'z',-.15); d = smax(d,-box(r,h,.005),.003)
    for c,h in ((V(.050,1.836,.060),(.010,.03,.022)),(V(.052,1.846,-.030),(.009,.03,.024)),(V(.050,1.79,-.142),(.011,.018,.03)),(V(.046,1.655,-.148),(.014,.009,.03))): d = smax(d,-box(q-c,h,.006),.003)
    return d
def peak(p):
    x,z = p[...,0],p[...,2]; ax = np.abs(x); t = np.clip((z-.06)/.235,-.3,1.2); y0 = 1.822+.030*t-.020*t*t-3.6*x*x*(1-.35*t)+.006*np.exp(-((ax-.036)/.010)**2)-.004*np.exp(-(ax/.022)**2); w = np.interp(z,[.0,.06,.12,.22,.295],[.100,.114,.112,.100,.078])
    d = smax(np.abs(p[...,1]-y0)*.86-.0042, np.maximum(ax-w, np.maximum(.012+.30*np.maximum(0,.09-ax)-z, z-.292+1.6*x*x)), .006); q = p.copy(); q[...,0] = ax
    d = smax(d, -box(rot(q,V(.064,1.83,.165),'y',.10),(.013,.06,.042),.008), .004); arm = smax(np.abs(shellBase(p)-.005)-.0045, box(rot(q,V(.118,1.775,.050),'x',.55),(.06,.026,.045),.012), .005); d = smin(d,arm,.012)
    return np.minimum(d, ell(q,V(.131,1.768,.040),V(.007,.013,.013)))
def gog(p):   # frame: a padded ring in the opening, and a curved lens set into it
    x,y,z = p[...,0],p[...,1],p[...,2]; ax = np.abs(x); sf = np.sqrt((x/1.02)**2+(z+.010)**2)-.136; o = smax(np.abs(y-1.697)-.044+.10*np.maximum(0,ax-.055), ax-.100, .03); nose = np.sqrt(x*x+(y-1.642)**2)-.024; o = smax(o,-nose,.014)
    ring = np.sqrt(np.maximum(np.abs(o+.006)-.004,0)**2+np.maximum(np.abs(sf)-.012,0)**2)-.0062; return ring,smax(np.abs(sf-.004)-.0032-.0*x,o+.004,.003)
frame = lambda p: gog(p)[0]
lens = lambda p: gog(p)[1]
def strap(p):
    y,z = p[...,1],p[...,2]; c = 1.702+.10*np.minimum(0,z-.03)*-.35; return smax(smax(np.abs(shellBase(p)-.0035)-.0030, np.abs(y-c)-.0215, .003), z-.062, .004)
def wrap(p):
    x,y,z = p[...,0],p[...,1],p[...,2]; an = np.arctan2(x,z); rr = np.sqrt(x*x+((z-.006)*.93)**2); yc = 1.528+.014*np.cos(an)*-1+.008*np.sin(an*2); d = np.sqrt(((rr-.088)/.95)**2+((y-yc)*.72)**2)-.027
    d = d-.0075*(ridge(np.stack([y*26+np.sin(an)*1.1,np.cos(an)*1.3,np.sin(an)*1.3+y*9],-1))-.3); knot = ell(p,V(.018,1.530,-.120),V(.030,.026,.024)); return smin(d,knot-.004*(ridge(p*30)-.3),.012)
def face(p): return smin(smin(ell(p,V(0,1.700,.012),V(.083,.112,.098)), cone(p,V(0,1.47,-.012),V(0,1.64,-.004),.062,.058), .03), ell(p,V(0,1.655,.108),V(.014,.020,.018)), .015)

PARTS = [ # name, distance, box, voxel, triangles, mirrored, texture share
 ('jersey',jersey,(-.60,.80,-.20,.60,1.60,.20),.0060,4200,0,1.0),('shorts',shorts,(-.26,.52,-.20,.26,1.06,.20),.0060,2300,0,.9),('waist',waist,(-.2,.9,-.16,.2,1.08,.16),.010,150,0,.3),
 ('leg',leg,(.03,.03,-.10,.25,.75,.12),.0050,620,1,.9),('guard',guard,(.04,.30,.0,.25,.70,.12),.0036,520,1,1.1),('shoe',shoe,(.11,-.01,-.11,.25,.18,.24),.0036,900,1,1.1),('glove',glove,(.45,.90,-.06,.72,1.18,.07),.0030,1000,1,1.1),
 ('helmet',helmet,(-.17,1.48,-.20,.17,1.90,.26),.0040,2400,0,1.7),('peak',peak,(-.16,1.70,-.02,.16,1.90,.32),.0034,620,0,1.5),('frame',frame,(-.13,1.62,.0,.13,1.77,.17),.0030,420,0,1.4),('lens',lens,(-.13,1.62,.0,.13,1.77,.17),.0036,200,0,1.4),('strap',strap,(-.17,1.62,-.20,.17,1.78,.10),.0036,420,0,1.5),('wrap',wrap,(-.15,1.44,-.17,.15,1.60,.16),.0050,700,0,1.2),('face',face,(-.12,1.44,-.12,.12,1.84,.16),.0070,260,0,.5)]
def field(fn,bx,h):
    ax = [np.arange(bx[i],bx[i+3]+h,h,'f4') for i in range(3)]; out = np.empty([len(a) for a in ax],'f4')
    for i in range(0,len(ax[0]),24): X,Y,Z = np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'); out[i:i+24] = fn(np.stack([X,Y,Z],-1))
    out[[0,-1]] = np.maximum(out[[0,-1]],h); out[:,[0,-1]] = np.maximum(out[:,[0,-1]],h); out[:,:,[0,-1]] = np.maximum(out[:,:,[0,-1]],h); return out,np.array(bx[:3],'f4')
if __name__ == '__main__':
    only = sys.argv[1:]; res = {}
    for n,fn,bx,h,tri,mir,sh in PARTS:
        if only and n not in only: continue
        f,o = field(fn,bx,h); v,i,_,_ = marching_cubes(f,0,spacing=(h,h,h)); v = v+o; res[n+'_v'] = v.astype('f4'); res[n+'_i'] = i.astype('i4'); print(n,len(v),len(i),v.min(0).round(3),v.max(0).round(3),flush=True)
    np.savez('/home/claude/rider/high.npz',**res)
