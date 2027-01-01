import numpy as np,json,base64
m=np.load('/home/claude/rig/rig.npz'); bones=json.load(open('/home/claude/rig/bones.json')); S=1.04
P=m['P']*np.array([-S,S,-S]); C=(m['C']*255).round().astype(int); J=m['J'].copy(); W=(m['W']*255).round().astype(int); W[:,0]+=255-W.sum(1); J[W==0]=0
C=np.where(C.max(1,keepdims=True)<75,(C*1.22+7).round().astype(int),C); pal,ci=np.unique(C,axis=0,return_inverse=True); ci=ci.ravel()
q=(P/2.2*32767).round().astype(int); key=np.concatenate([q,ci[:,None],J,W],1); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); I=inv[m['I']].reshape(-1,3)
I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]
print('welded',len(u),'tris',len(I),'colours',len(pal),pal.tolist())
b=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
d={'p':b(u[:,:3],'<i2'),'c':b(u[:,3],'u1'),'j':b(u[:,4:8],'u1'),'w':b(u[:,8:12],'u1'),'i':b(I.ravel(),'<u2'),'pal':pal.ravel().tolist(),'b':[[n,p]+[round(v,4) for v in (np.array(x)*[-S,S,-S]).tolist()] for n,p,x in bones]}
s=json.dumps(d,separators=(',',':')); open('/home/claude/rig/hero.json','w').write(s); print(len(s))
