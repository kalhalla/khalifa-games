# writes src/data.js: everything the game knows about the real city
import numpy as np,cv2,pickle,math,base64,io
from PIL import Image
M=1.3406
lab=np.load('/tmp/gl_lab.npy'); H,W=lab.shape
items,bc=pickle.load(open('/tmp/gl_items.pkl','rb'))
Zf=np.load('/tmp/gl_h.npy')
bm=(lab==7)
def wx(px): return (px-W/2)*M
def wz(py): return (py-H/2)*M
b64=lambda a: base64.b64encode(np.asarray(a).tobytes()).decode()
# towers still standing: map pixel, metres
TOW=[(142,1683,67),(330,1645,67),(304,1566,67),(177,1546,67),(885,1142,56),(977,1127,56),(1040,1107,56),(1107,1085,56),(1132,75,78),(1127,122,78),(350,1881,48)]
# places modelled by hand; their plain footprints are removed
CUT=[(660,1782,42),(2015,2886,115),(1973,1220,40),(2034,1192,40),(662,3065,0)]
BAR=(2985,1150,3275,1345)
S=dict(ten=0,semi=1,shed=2,tower=3,civic=4,church=5,prison=6,city=7,flat=8)
def touch(cx,cy,ax,ay,L):
    n=0
    for s in (1,-1):
        for e in (2.5,4):
            x=int(cx+s*ax*(L/2+e)); y=int(cy+s*ay*(L/2+e))
            if 0<=x<W and 0<=y<H and bm[y,x]: n+=1;break
    return n
rects=[];polys=[];cnt={}
for t in items:
    cx,cy=t['cx'],t['cy']
    if cy>H+5: continue
    if any(math.hypot(cx-a,cy-b)<r for a,b,r in CUT): continue
    w,h,a=t['w'],t['h'],math.radians(t['a'])
    ax,ay=math.cos(a),math.sin(a)
    tw=touch(cx,cy,ax,ay,w); th=touch(cx,cy,-ay,ax,h)
    if th>tw or (th==tw and h>w): w,h=h,w; a+=math.pi/2
    wm,dm=w*M,h*M; ar=t['area']; n=bc[t['blk']]; sm=min(wm,dm); lg=max(wm,dm)
    lc=np.bincount(lab[max(0,int(cy-16)):int(cy+16),max(0,int(cx-16)):int(cx+16)].ravel(),minlength=12)
    ind=lc[2]>lc[1]*1.1
    city=(cx<660 and cy>1880 and cy<2700) or (cx<500 and cy>1700 and cy<1900)
    seed=(int(cx*7)^int(cy*13))&255
    tow=[q for q in TOW if math.hypot(cx-q[0],cy-q[1])<16]
    roof=1; hip=0; chim=0
    if tow and ar>250: st='tower';e=tow[0][2];roof=0
    elif BAR[0]<cx<BAR[2] and BAR[1]<cy<BAR[3]: st='prison';e=13 if ar>300 else 6
    elif t['wo']: st='church';e=11
    elif city: st='city';e=17+(seed%3)*3.2 if ar>150 else 9; roof=0 if ar>700 else 1
    elif ind and ar>220 or ar>2600: st='shed';e=8.5 if ar<2500 else 11; roof=1 if ar<6000 else 0
    elif ar>850: st='civic';e=10.5;roof=0
    elif n>=3 and ar>=120 and sm>8: st='ten';e=13.4;chim=1
    elif n>=3 and ar<120: st='semi';e=5.6;chim=1
    elif ar>=330: st='flat';e=10.2;roof=1
    elif ar<45: st='semi';e=3.2
    else: st='semi';e=5.6;hip=1;chim=1
    # Dennistoun, Haghill and Parkhead closes on their own in a street of tenements
    if st=='semi' and n==2 and ar>150 and 1150<cx<2350 and 1650<cy<2150: st='ten';e=13.4;hip=0
    rh=0 if not roof else {'ten':3.6,'semi':2.6,'shed':2.2,'church':8,'city':3.4,'prison':3.2,'civic':2,'flat':3,'tower':0}[st]*min(1,dm/9)
    cnt[st]=cnt.get(st,0)+1
    if t['fr']>.80 or ar<70:
        rects.append((wx(cx),wz(cy),wm,dm,a%(math.pi*2),S[st],e,rh,hip,chim,seed))
    else:
        m=cv2.dilate(t['m'],np.ones((3,3),np.uint8))
        cs,hi=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
        rings=[]
        o=max(range(len(cs)),key=lambda k:cv2.contourArea(cs[k]))
        eps=1.25 if ar<3000 else 1.7
        p=cv2.approxPolyDP(cs[o],eps,True)[:,0,:]
        if len(p)<3: continue
        rings.append(p)
        for k in range(len(cs)):
            if hi[0][k][3]==o and cv2.contourArea(cs[k])>60:
                q=cv2.approxPolyDP(cs[k],eps,True)[:,0,:]
                if len(q)>=3: rings.append(q)
        polys.append((wx(cx),wz(cy),S[st],e,seed,[[(wx(x+t['x']-2),wz(y+t['y']-2)) for x,y in r] for r in rings]))
print('rects',len(rects),'polys',len(polys),cnt)
R=np.zeros((len(rects),8),np.int16)
for i,r in enumerate(rects):
    R[i]=[round(r[0]*10),round(r[1]*10),round(r[2]*10),round(r[3]*10),round(r[4]*5000),r[5]|(r[8]<<4)|(r[9]<<5),round(r[6]*10)|0,round(r[7]*10)|(r[10]<<7)]
P=[len(polys)]
for p in polys:
    P+= [round(p[0]*10),round(p[1]*10),p[2],round(p[3]*10),p[4],len(p[5])]
    for r in p[5]:
        P.append(len(r)); [P.extend((round(x*10),round(z*10))) for x,z in r]
P=np.array(P,np.int16); print('poly ints',P.size)
# --- ground masks at half size
def down(m): return cv2.resize(m.astype(np.float32),(W//2,H//2),interpolation=cv2.INTER_AREA)
k9=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15))
maj=((lab==9)|(lab==10)).astype(np.uint8); free=~bm
majc=(cv2.morphologyEx(maj,cv2.MORPH_CLOSE,k9)>0)&free
minr=(lab==8)
rail=(lab==11)&~majc
water=cv2.morphologyEx((lab==6).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))>0
water&=~bm
from scipy import ndimage as ND
l,n=ND.label(water); s=np.bincount(l.ravel()); kk=s>700; kk[0]=False; water=kk[l]
wood=lab==5
pl=cv2.medianBlur(lab,9)
paved=np.where(pl==2,1.,np.where(pl==1,.5,np.where(pl==3,.25,np.where(np.isin(pl,[7,8,9,10,11]),.6,0.))))
def q(a,n=15): return (np.round(np.clip(a,0,1)*n)*255/n).astype(np.uint8)
# roads are stored as distance to the kerb: 0.5 is the edge, 8 m either way
def sdf(m):
    m=cv2.GaussianBlur(m.astype(np.float32),(0,0),2.1)
    m=cv2.resize(m,(W*2,H*2),interpolation=cv2.INTER_CUBIC)>.48
    m=m.astype(np.uint8);d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5)
    d=cv2.GaussianBlur(d,(0,0),2.5)[::4,::4]*M/2
    return (np.clip(d/16+.5,0,1)*255).astype(np.uint8)[:H//2,:W//2]
bl=lambda m,n:q(cv2.GaussianBlur(down(m),(0,0),1.0),n)
A=np.dstack([sdf(majc|minr),bl(wood,15),bl(water,31)])
B=np.dstack([bl(paved,15),bl(rail,15),sdf(majc)])
def png(a):
    f=io.BytesIO(); Image.fromarray(a).save(f,'PNG',optimize=True); return f.getvalue()
pa,pb=png(A),png(B); print('png',len(pa)//1024,len(pb)//1024)
# --- heights on a 16 px grid
gx=np.arange(0,W+1,16,dtype=np.float32); gy=np.arange(0,H+1,16,dtype=np.float32)
Zs=cv2.GaussianBlur(Zf,(0,0),1.1)
mx,my=np.meshgrid(gx/8,(gy+130)/8)
Z=cv2.remap(Zs,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
print('grid',Z.shape,Z.min(),Z.max())
# --- movement grid, 8 px (10.7 m) cells: low nibble building share, high bits kind
gw,gh=W//8,H//8
def cell(m): return m[:gh*8,:gw*8].reshape(gh,8,gw,8).mean((1,3))
nb=cell(bm);nw=cell(water);nr=cell(majc|minr);nwd=cell(wood)
G=np.minimum(15,np.round(nb*15)).astype(np.uint8)
kind=np.where(nw>.5,3,np.where(nr>.22,1,np.where(nwd>.5,2,0))).astype(np.uint8)
G|=kind<<4
# keep bridges open: a main road cell is never water
G[(cell(majc)>.12)&(kind==3)]=16
print('cells',gw,gh,'water',(kind==3).sum())
open('src/data.js','w').write(f"""// made by map/export.py from OpenStreetMap (ODbL) and open elevation tiles; do not edit
export const W={W*M:.2f},H={H*M:.2f},M={M},GW={gw},GH={gh},HW={Z.shape[1]},HH={Z.shape[0]},HS={16*M:.4f},CS={8*M:.4f};
export const RECTS="{b64(R)}";
export const POLYS="{b64(P)}";
export const HEIGHTS="{b64((Z*100).astype(np.uint16))}";
export const CELLS="{b64(G)}";
""")
open('src/masks.js','w').write(f"""export const MASKA="data:image/png;base64,{base64.b64encode(pa).decode()}";
export const MASKB="data:image/png;base64,{base64.b64encode(pb).decode()}";
""")
