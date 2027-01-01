# turns the joined map into game data: ground masks, footprints, heights, movement grid
import numpy as np,cv2,json,math
from scipy import ndimage as ND
M=1.3406  # metres per map pixel at this latitude
im=cv2.imread('/tmp/gl_map.png')[130:3250][:,:,::-1].astype(np.int32)
H,W=im.shape[:2]
def near(hexs,t):
    o=np.zeros((H,W),bool)
    for h in hexs:
        c=np.array([int(h[k:k+2],16) for k in (0,2,4)]); o|=(np.abs(im-c).max(2)<=t)
    return o
fill=near(['d9d0c9'],4)|near(['c4b6ab','c5b9ae'],0)
line=near(['c2b5aa','c3b5aa','c8bcb3','c9bdb4','c6bbb1','c5b9ae','d1c6bd','d5cbc4','d4cbc4','c3b5ab','cdc3bb','c5b8ae','ccc0b7','d8cec7'],3)
dark=(im.max(2)<120)&((im.max(2)-im.min(2))<40)
# places of worship are a darker brown
wor=near(['c4b6ab'],2)
wor=cv2.morphologyEx(wor.astype(np.uint8),cv2.MORPH_OPEN,np.ones((4,4),np.uint8))>0
road_min=near(['ffffff','fefefe','fffefe'],2)
road_min=cv2.morphologyEx(road_min.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
road_maj=near(['f7fabf','fcd6a4','e892a2'],6)
road_mot=near(['eb7d54','f6e856','f0a54f'],14)
water=near(['aad3df'],6)
wood=near(['add19e'],5)
green=near(['cdebb0','c8facc','aacbaf','c8d7ab','dffce2','def6c0','88e0be'],7)
brown=near(['c7c7b4'],6)
indus=near(['ebdbe8','ffd6d1','f2dad9','eeeeee','ededed','dddde8'],4)
resid=near(['e0dfdf','ffffe5','f2efe9'],3)
grey=(np.abs(im-112).max(2)<14)
def clean(m,a):
    l,n=ND.label(m,np.ones((3,3))); s=np.bincount(l.ravel()); k=s>=a; k[0]=False; return k[l]
# railway: thin dark lines, long
rl=cv2.morphologyEx(grey.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
n,l,st,_=cv2.connectedComponentsWithStats(rl,connectivity=8)
rail=np.zeros((H,W),bool)
for i in range(1,n):
    if max(st[i,2],st[i,3])>150: rail|=(l==i)
# label map with holes under lettering filled from the closest known pixel
lab=np.zeros((H,W),np.uint8)
C=dict(resid=1,indus=2,brown=3,green=4,wood=5,water=6,bld=7,rmin=8,rmaj=9,rmot=10,rail=11)
for k,m in (('resid',resid),('indus',indus),('brown',brown),('green',green),('wood',wood),('water',water),('rmin',clean(road_min,60)),('rmaj',clean(road_maj,8)),('rmot',clean(road_mot,8)),('bld',fill|line)): lab[m]=C[k]
unk=lab==0
# vote in a window, nearest as the fallback
votes=np.stack([cv2.boxFilter((lab==c).astype(np.float32),-1,(7,7)) for c in range(1,11)])
v=votes.argmax(0)+1; have=votes.max(0)>0.04
idx=ND.distance_transform_edt(unk,return_distances=False,return_indices=True)
nr=lab[idx[0],idx[1]]
lab2=np.where(unk,np.where(have,v,nr),lab).astype(np.uint8)
lab2[rail&~np.isin(lab2,[7])]=11
text=cv2.dilate((im.max(2)<150).astype(np.uint8),np.ones((9,9),np.uint8))>0
el=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41))
for c in (9,10):
    g=cv2.morphologyEx((lab2==c).astype(np.uint8),cv2.MORPH_CLOSE,el)>0
    lab2[g&text&~fill&~line&~rail&(lab2!=7)]=c
np.save('/tmp/gl_lab.npy',lab2)
# --- footprints: each property is a fill island inside its outline
bm=lab2==7
inner=fill|(unk&bm&~line)
inner=cv2.morphologyEx(inner.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))
n,l,st,ce=cv2.connectedComponentsWithStats(inner,connectivity=4)
blocks,_=ND.label(bm)
items=[]
for i in range(1,n):
    a=st[i,4]
    if a<14: continue
    x,y,w,h=st[i,:4]
    m=(l[y:y+h,x:x+w]==i).astype(np.uint8)
    m=cv2.copyMakeBorder(m,2,2,2,2,cv2.BORDER_CONSTANT)
    cs,hi=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    outer=max(cs,key=cv2.contourArea)
    (cx,cy),(rw,rh),ang=cv2.minAreaRect(outer)
    rw+=2;rh+=2                       # give back the outline
    area=a+1.0*cv2.arcLength(outer,True)+3
    fr=area/(rw*rh)
    wo=wor[y:y+h,x:x+w][m[2:-2,2:-2]>0].mean()>.5
    blk=np.bincount(blocks[y:y+h,x:x+w][m[2:-2,2:-2]>0]).argmax()
    items.append(dict(cx=cx+x-2,cy=cy+y-2,w=rw,h=rh,a=ang,area=area*M*M,fr=fr,wo=bool(wo),blk=int(blk),i=i,x=x,y=y,cs=cs,hi=hi,m=m))
print('footprints',len(items))
import collections
bc=collections.Counter(t['blk'] for t in items)
print('single',sum(1 for t in items if bc[t['blk']]==1),'rect',sum(1 for t in items if t['fr']>.8))
ar=np.array([t['area'] for t in items]); print(np.percentile(ar,[5,25,50,75,90,97,100]).round())
import pickle; pickle.dump((items,dict(bc)),open('/tmp/gl_items.pkl','wb'))
pal=np.array([[0,0,0],[225,225,228],[205,200,208],[190,186,170],[235,240,238],[120,150,120],[90,120,140],[150,95,80],[110,110,115],[80,80,85],[50,50,55],[20,20,20]],np.uint8)
cv2.imwrite('/tmp/lab.png',pal[lab2][:,:,::-1])
cv2.imwrite('/tmp/lab_s.jpg',cv2.resize(pal[lab2][:,:,::-1],None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
