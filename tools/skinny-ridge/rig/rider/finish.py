"""Thin, unwrap, paint, skin and pack the rider. Writes rider.glb (for anyone) and hero.json (for the game)."""
import bpy, numpy as np, json, base64, io, struct, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from build import *
TEX = 1024; Z = np.load('high.npz'); FN = {n:fn for n,fn,*_ in PARTS}; bpy.ops.wm.read_factory_settings(use_empty=True); col = bpy.context.scene.collection; obs = []
SOFT = ['jersey','shorts','waist','leg','glove','wrap','face','strap']; HARD = ['guard','shoe','helmet','peak','frame','lens']
for n,fn,bx,h,tri,mir,sh in PARTS:
    v,i = Z[n+'_v'],Z[n+'_i']; m = bpy.data.meshes.new(n); m.from_pydata(v.tolist(),[],i.tolist()); o = bpy.data.objects.new(n,m); col.objects.link(o); bpy.context.view_layer.objects.active = o
    md = o.modifiers.new('s','SMOOTH'); md.factor = .5; md.iterations = 2; md = o.modifiers.new('d','DECIMATE'); md.ratio = tri/len(i); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    for q in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=q.name)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(82),island_margin=.0,area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    uv = o.data.uv_layers.active.data; V0 = np.array([q.co for q in o.data.vertices]); A3 = AU = 0
    L = o.data.loops
    for p in o.data.polygons: a,b,c = [V0[L[k].vertex_index] for k in p.loop_indices]; A3 += np.linalg.norm(np.cross(b-a,c-a)); a,b,c = [np.array(uv[k].uv) for k in p.loop_indices]; AU += abs((b-a)[0]*(c-a)[1]-(b-a)[1]*(c-a)[0])
    s = np.sqrt(A3/AU)*sh
    for q in uv: q.uv = (q.uv[0]*s,q.uv[1]*s)
    obs.append(o)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=.0045,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
# ---------- weights: cloth borrows from the old rider, which already bent well; the rest is worked out from the joints ----------
old = np.load('rig.npz'); OP,OJ,OW = old['P'],old['J'],old['W']; ID = {n:i for i,n in enumerate(BN)}
def borrow(v,allow):
    al = np.array([n in allow for n in BN]); D = np.zeros((len(OP),len(BN)),'f4'); [np.add.at(D,(np.arange(len(OP)),OJ[:,k]),OW[:,k]) for k in range(4)]; keep = D[:,al].sum(1)>.6; D[:,~al] = 0; D = D[keep]/D[keep].sum(1,keepdims=True); d,i = cKDTree(OP[keep]).query(v,24); w = 1/(d+.012)**2; w /= w.sum(1,keepdims=True); return (D[i]*w[...,None]).sum(1)
def smooth(W,F,n,it):
    E = np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0)
    for _ in range(it): S = W.copy(); c = np.ones(n); np.add.at(S,E[:,0],W[E[:,1]]); np.add.at(S,E[:,1],W[E[:,0]]); np.add.at(c,E[:,0],1); np.add.at(c,E[:,1],1); W = S/c[:,None]
    return W
def one(v,**k): W = np.zeros((len(v),len(BN)),'f4'); [W.__setitem__((slice(None),ID[a]),b) for a,b in k.items()]; return W
ARMS = [s+q for s in ('Left','Right') for q in ('Shoulder','Arm','ForeArm')]
def weigh(n,v,F):
    y = v[:,1]
    if n == 'jersey': return smooth(borrow(v,['Hips','Spine','Spine1','Spine2','Neck']+ARMS),F,len(v),3)
    if n == 'shorts': W = borrow(v,['Hips','LeftUpLeg','RightUpLeg']); return smooth(W,F,len(v),5)
    if n == 'waist': return one(v,Hips=.7,Spine=.3)
    if n in ('leg','guard'):
        k = 1-ss(.515,.625,y) if n == 'leg' else .42+.40*(1-ss(.47,.60,y)); a = 1-ss(.085,.15,y); return one(v,LeftUpLeg=1-k,LeftLeg=k*(1-a),LeftFoot=k*a)
    if n == 'shoe': t = ss(.095,.150,v[:,2]); return one(v,LeftFoot=1-t,LeftToeBase=t)
    if n == 'glove':
        W = np.zeros((len(v),len(BN)),'f4'); ch = [('Index',),('Middle',),('Ring',),('Pinky',),('Thumb',)]; D = []
        for (f,) in ch: a,b,c = [B['LeftHand'+f+i] for i in '123']; e = c+(c-b); D.append(np.minimum.reduce([cone(v,a,b,0,0),cone(v,b,c,0,0),cone(v,c,e,0,0)]))
        D = np.array(D).T; w = 1/(D+.002)**5; w /= w.sum(1,keepdims=True)
        for q,(f,) in enumerate(ch):
            a,b,c = [B['LeftHand'+f+i] for i in '123']; u = (c-a)/np.linalg.norm(c-a); t = (v-a)@u; tb,tc = (b-a)@u,(c-a)@u; r = .008; k1 = ss(-.012,.010,t); k2 = ss(tb-r,tb+r,t); k3 = ss(tc-r,tc+r,t)
            W[:,ID['LeftHand'+f+'1']] += w[:,q]*(k1-k2*k1); W[:,ID['LeftHand'+f+'2']] += w[:,q]*(k2*k1-k3*k2); W[:,ID['LeftHand'+f+'3']] += w[:,q]*k3*k2; W[:,ID['LeftHand']] += w[:,q]*(1-k1)
        ax = (WR-EL)/np.linalg.norm(WR-EL); f = 1-ss(-.03,.008,(v-WR)@ax); W *= 1-f[:,None]; W[:,ID['LeftForeArm']] += f*.8; W[:,ID['LeftHand']] += f*.2; return W
    if n == 'wrap': k = ss(1.49,1.58,y); return one(v,Spine2=.75*(1-k)+.2,Neck=.25*(1-k)+.8*k-.0)
    if n == 'face': k = ss(1.50,1.60,y); return one(v,Neck=1-k,Head=k)
    return one(v,Head=1.)
# ---------- gather ----------
def grad(fn,p,e=.004): g = np.stack([fn(p+V(*(e if k==a else 0 for k in range(3))))-fn(p-V(*(e if k==a else 0 for k in range(3)))) for a in range(3)],-1); return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-6)
PP,NN,UU,WW,PI,FF,tot = [],[],[],[],[],{'s':[],'h':[]},0; MIR = [i for i,n in enumerate(BN)]; swap = [BN.index(n.replace('Left','#').replace('Right','Left').replace('#','Right')) for n in BN]; RS = []
for o,(n,fn,bx,h,tri,mir,sh) in zip(obs,PARTS):
    m = o.data; v = np.array([q.co for q in m.vertices],'f4'); F = np.array([[m.loops[k].vertex_index for k in p.loop_indices] for p in m.polygons]); uv = np.array([q.uv for q in m.uv_layers.active.data],'f4').reshape(-1,3,2)
    nm = grad(fn,v,.005); gn = np.array([q.normal for q in m.vertices],'f4'); nm = np.where((nm*gn).sum(1,keepdims=True)>.2,nm,gn); W = weigh(n,v,F); print(n,len(v),len(F),flush=True)
    key = np.concatenate([F.reshape(-1,1),np.round(uv.reshape(-1,2)*65535)],1); u,inv = np.unique(key,axis=0,return_inverse=True); inv = inv.ravel(); vi = u[:,0].astype(int); uq = u[:,1:]/65535
    for side in range(1+mir):
        p,q,w = v[vi],nm[vi],W[vi]; I = inv.reshape(-1,3)
        if side: p = p*V(-1,1,1); q = q*V(-1,1,1); w = w[:,swap]; I = I[:,::-1]
        PP.append(p); NN.append(q); UU.append(uq); WW.append(w); FF['s' if n in SOFT else 'h'].append(I+tot); tot += len(p)
    RS.append((n,v,nm,uv,F))
P,N,U,W = map(np.concatenate,(PP,NN,UU,WW)); I = np.concatenate(FF['s']+FF['h']); ns = sum(map(len,FF['s']))*3; o4 = np.argsort(-W,1)[:,:4]; w4 = np.take_along_axis(W,o4,1); w4 /= w4.sum(1,keepdims=True); print('verts',len(P),'tris',len(I))
np.savez('low.npz',P=P,N=N,U=U,J=o4,W=w4,I=I,ns=ns)
import pickle; pickle.dump(RS,open('rs.pkl','wb'))
