import json,struct,sys,numpy as np
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bin=b[20+n+8:]
print({k:(len(v) if isinstance(v,list) else v) for k,v in j.items() if k not in('accessors','bufferViews')})
print('nodes',j['nodes'][:4]); print('mats',j.get('materials')); print('images',[{k:v for k,v in i.items()} for i in j.get('images',[])])
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(bin,t,a['count']*c,o).reshape(-1,c)
for m in j['meshes']:
    for p in m['primitives']:
        print(p); P=acc(p['attributes']['POSITION']); I=acc(p['indices']).ravel() if 'indices' in p else np.arange(len(P)); print('verts',len(P),'tris',len(I)//3,'min',P.min(0),'max',P.max(0))
        UV=acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(P),2)); N=acc(p['attributes']['NORMAL']) if 'NORMAL' in p['attributes'] else P*0
        np.savez('mesh.npz',P=P,I=I,UV=UV,N=N)
for k,i in enumerate(j.get('images',[])):
    v=j['bufferViews'][i['bufferView']]; o=v.get('byteOffset',0); open(f'tex{k}.bin','wb').write(bin[o:o+v['byteLength']])
