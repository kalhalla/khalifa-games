import numpy as np, json, base64, struct
z = np.load('low.npz'); P,N,U,J,W,I,ns = [z[k] for k in ('P','N','U','J','W','I','ns')]; B = json.load(open('bones.json')); S = 1.04
# ---- a plain GLB anyone can open: y up, facing +z
blob = b''; views = []; accs = []
def add(a,ct,ty,tgt=None,mm=False,norm=False):
    global blob
    while len(blob)%4: blob += b'\0'
    views.append({'buffer':0,'byteOffset':len(blob),'byteLength':a.nbytes,**({'target':tgt} if tgt else {})}); blob += a.tobytes(); accs.append({'bufferView':len(views)-1,'componentType':ct,'count':len(a),'type':ty,**({'min':a.min(0).tolist(),'max':a.max(0).tolist()} if mm else {}),**({'normalized':True} if norm else {})}); return len(accs)-1
pos,nor,uv = add(P.astype('<f4'),5126,'VEC3',34962,True),add(N.astype('<f4'),5126,'VEC3',34962),add(np.stack([U[:,0],1-U[:,1]],1).astype('<f4'),5126,'VEC2',34962)
j,w = add(J.astype('u1'),5121,'VEC4',34962),add(W.astype('<f4'),5126,'VEC4',34962); idx = I.ravel().astype('<u2'); i0,i1 = add(idx[:ns],5123,'SCALAR',34963),add(idx[ns:],5123,'SCALAR',34963)
ibm = np.tile(np.eye(4,dtype='<f4'),(len(B),1,1)); ibm[:,3,:3] = -np.array([b[2] for b in B]); im = add(ibm.reshape(-1,16),5126,'MAT4')
img = open('tex.png','rb').read()
while len(blob)%4: blob += b'\0'
views.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(img)}); blob += img
nodes = [{'name':n,'translation':(np.array(x)-(np.array(B[p][2]) if p>=0 else 0)).round(5).tolist(),**({'children':c} if (c:=[k for k,q in enumerate(B) if q[1]==i]) else {})} for i,(n,p,x) in enumerate(B)]; nodes.append({'name':'Rider','mesh':0,'skin':0}); at = dict(POSITION=pos,NORMAL=nor,TEXCOORD_0=uv,JOINTS_0=j,WEIGHTS_0=w)
g = {'asset':{'version':'2.0','generator':'Skinny Ridge BMX rider'},'scene':0,'scenes':[{'nodes':[0,len(B)]}],'nodes':nodes,'meshes':[{'name':'Rider','primitives':[{'attributes':at,'indices':i0,'material':0},{'attributes':at,'indices':i1,'material':1}]}],'skins':[{'joints':list(range(len(B))),'inverseBindMatrices':im,'skeleton':0}],
 'materials':[{'name':'Cloth','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.85}},{'name':'Hard','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.3}}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9987}],'images':[{'bufferView':len(views)-1,'mimeType':'image/png'}],'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
while len(blob)%4: blob += b'\0'
g['buffers'][0]['byteLength'] = len(blob); js = json.dumps(g,separators=(',',':')).encode(); js += b' '*(-len(js)%4); open('rider.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(blob))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
# ---- the same thing small, for the page: turned to face -z and scaled to the bike
T = np.array([-S,S,-S]); b64 = lambda a,t: base64.b64encode(a.astype(t).tobytes()).decode(); wi = (W*255).round().astype(int); wi[:,0] += 255-wi.sum(1); J = J.copy(); J[wi==0] = 0
d = {'p':b64((P*T/2.2*32767).round(),'<i2'),'n':b64((N*[-1,1,-1]*127).round().clip(-127,127),'i1'),'u':b64((U*65535).round(),'<u2'),'j':b64(J,'u1'),'w':b64(wi,'u1'),'i':b64(I.ravel(),'<u2'),'ns':int(ns),'tex':'data:image/webp;base64,'+base64.b64encode(open('tex.webp','rb').read()).decode(),'b':[[n,p]+[round(float(v),4) for v in np.array(x)*T] for n,p,x in B]}
s = json.dumps(d,separators=(',',':')); open('hero.json','w').write(s); print('hero',len(s)//1024,'KB; glb',(len(js)+len(blob))//1024,'KB')
