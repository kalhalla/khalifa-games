import json,struct,numpy as np,base64
b=open("/mnt/user-data/uploads/035bda49-BMX-Rider-42.glb",'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[20+n+8:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    return np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
N=j['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def loc(x):
    m=np.eye(4); q=x.get('rotation',[0,0,0,1]); a,b_,c,d=q
    R=np.array([[1-2*(b_*b_+c*c),2*(a*b_-c*d),2*(a*c+b_*d)],[2*(a*b_+c*d),1-2*(a*a+c*c),2*(b_*c-a*d)],[2*(a*c-b_*d),2*(b_*c+a*d),1-2*(a*a+b_*b_)]]); m[:3,:3]=R*np.array(x.get('scale',[1,1,1])); m[:3,3]=x.get('translation',[0,0,0]); return m
def W(i): return (W(par[i]) if i in par else np.eye(4))@loc(N[i])
sk=j['skins'][0]; J=sk['joints']; ibm=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
bones=[]
for k,i in enumerate(J):
    w=W(i); bind=np.linalg.inv(ibm[k]); p=par.get(i); bones.append((N[i]['name'],J.index(p) if p in J else -1,bind[:3,3].round(4).tolist())); 
    if np.abs(w[:3,3]-bind[:3,3]).max()>.002: print('REST DIFFERS',N[i]['name'])
P=[];C=[];JI=[];WT=[];I=[];off=0
srgb=lambda v: np.where(v<=.0031308,v*12.92,1.055*np.clip(v,0,1)**(1/2.4)-.055)
for m in j['meshes']:
    for p in m['primitives']:
        a=p['attributes']; q=acc(a['POSITION']); col=srgb(np.array(j['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3])); w=acc(a['WEIGHTS_0']); w=w/ (255 if w.dtype==np.uint8 else 65535 if w.dtype==np.uint16 else 1)
        P.append(q);C.append(np.tile(col,(len(q),1)));JI.append(acc(a['JOINTS_0']));WT.append(w);I.append(acc(p['indices']).ravel()+off);off+=len(q)
P=np.concatenate(P);C=np.concatenate(C);JI=np.concatenate(JI).astype(int);WT=np.concatenate(WT);I=np.concatenate(I)
print('verts',len(P),'tris',len(I)//3,'maxw',WT.sum(1).min(),WT.sum(1).max())
use=np.bincount(JI[WT>0].ravel(),minlength=len(J))
for k,(a,b2,c) in enumerate(bones): print(k,a,b2,c,'verts',use[k])
np.savez('rig.npz',P=P,C=C,J=JI,W=WT,I=I); json.dump(bones,open('bones.json','w'))
print('meshnodes',[(x['name'],x.get('mesh'),x.get('translation'),x.get('scale')) for x in N if 'mesh' in x], 'anims',len(j.get('animations',[])))
open('mesh.js','w').write('const M='+json.dumps({'P':P.ravel().round(4).tolist(),'C':C.ravel().round(3).tolist(),'I':I.tolist()}))
