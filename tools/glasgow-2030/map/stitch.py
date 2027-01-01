# joins the 15 saved map views and 9 height tiles into one sheet each (run once; needs the saved views)
import glob,math,numpy as np,cv2,sys
D='/tmp/claude-tool-results/13d244aa-4af0-5643-9f1f-bcc824009501/'
f=sorted(glob.glob(D+'mcp-remote-browser-blob-179876*.png'),key=lambda p:int(p.split('blob-')[1].split('-')[0]))
f=[p for p in f if cv2.imread(p).shape[:2]==(900,1280)]
f=f[-24:]
m=f[:15]; h=f[15:]
lats=[55.880614,55.872907,55.8652,55.857493,55.849786]; lons=[-4.235107,-4.2085,-4.181893]
P=2**24
def px(lat,lon):
    return (lon+180)/360*P,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*P
x0,y0=px(lats[0],lons[0]); x0=round(x0-640); y0=round(y0-450)
W=3760;H=3460
acc=np.zeros((H,W,3),np.float32); wt=np.zeros((H,W),np.float32)
mask=np.zeros((900,1280),np.uint8)+1
mask[:130,:402]=0; mask[792:,:380]=0; mask[880:,:]=0; mask[840:872,790:895]=0; mask[:52,1228:]=0
out=np.zeros((H,W,3),np.uint8); done=np.zeros((H,W),bool)
for i,p in enumerate(m):
    r,c=divmod(i,3); X,Y=px(lats[r],lons[c]); X=round(X-640)-x0; Y=round(Y-450)-y0
    im=cv2.imread(p)
    best=None
    for dy in range(-2,3):
        for dx in range(-2,3):
            xs,ys=max(0,X+dx),max(0,Y+dy); xe,ye=min(W,X+dx+1280),min(H,Y+dy+900)
            sub=im[ys-Y-dy:ye-Y-dy,xs-X-dx:xe-X-dx]; mk=mask[ys-Y-dy:ye-Y-dy,xs-X-dx:xe-X-dx].astype(bool)
            ov=mk&done[ys:ye,xs:xe]
            e=np.abs(sub[ov].astype(int)-out[ys:ye,xs:xe][ov]).mean() if ov.sum()>500 else (abs(dx)+abs(dy))
            if best is None or e<best[0]: best=(e,dx,dy)
    e,dx,dy=best; print(r,c,X,Y,'shift',dx,dy,'err %.2f'%e)
    xs,ys=max(0,X+dx),max(0,Y+dy); xe,ye=min(W,X+dx+1280),min(H,Y+dy+900)
    sub=im[ys-Y-dy:ye-Y-dy,xs-X-dx:xe-X-dx]; mk=mask[ys-Y-dy:ye-Y-dy,xs-X-dx:xe-X-dx].astype(bool)&~done[ys:ye,xs:xe]
    out[ys:ye,xs:xe][mk]=sub[mk]; done[ys:ye,xs:xe]|=mk
print('covered',done.mean(),'origin',x0,y0)
cv2.imwrite('/tmp/gl_map.png',out); np.save('/tmp/gl_done.npy',done)
order=[(3999,2556),(4000,2556),(3999,2557),(4000,2557),(3999,2555),(4000,2555),(4001,2555),(4001,2556),(4001,2557)]
E=np.zeros((768,768),np.float32)
for (tx,ty),p in zip(order,h):
    t=cv2.imread(p)[322:578,512:768].astype(np.float32)
    E[(ty-2555)*256:(ty-2554)*256,(tx-3999)*256:(tx-3998)*256]=t[:,:,2]*256+t[:,:,1]+t[:,:,0]/256-32768
print('height',E.min(),E.max())
# height tile px = 8 map px
ox=3999*256*8; oy=2555*256*8
yy,xx=np.mgrid[0:H:8,0:W:8].astype(np.float32)
Z=cv2.remap(E,(xx+x0-ox)/8-.5,(yy+y0-oy)/8-.5,cv2.INTER_CUBIC)
print(Z.shape,Z.min(),Z.max()); np.save('/tmp/gl_h.npy',Z)
cv2.imwrite('/tmp/gl_h.png',((Z-Z.min())/(Z.max()-Z.min())*255).astype(np.uint8))
