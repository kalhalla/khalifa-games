import numpy as np,bpy
from clay import *
z=np.load('low.npz'); P,N,U,I,ns=z['P'],z['N'],z['U'],z['I'],int(z['ns'])
s=setup(560,900,14); v=np.stack([P[:,0],-P[:,2],P[:,1]],-1); nn=np.stack([N[:,0],-N[:,2],N[:,1]],-1); img=bpy.data.images.load('/home/claude/rider/tex.png')
for k,(A,r) in enumerate(((I[:ns//3],.85),(I[ns//3:],.28))):
    m=bpy.data.meshes.new('r'); m.from_pydata(v.tolist(),[],A.tolist()); uv=m.uv_layers.new(); uv.data.foreach_set('uv',U[A.ravel()].ravel()); m.normals_split_custom_set(nn[A.ravel()].tolist()); mt=bpy.data.materials.new('m'); mt.use_nodes=True; nt=mt.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; nt.links.new(t.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=r; m.materials.append(mt); o=bpy.data.objects.new('r',m); bpy.context.scene.collection.objects.link(o)
from PIL import Image
im=[]
for k,(p,a,l) in enumerate([((0,1.15,4.6),(0,.95,0),75),((2.9,1.5,3.2),(0,.95,0),75),((-2.6,1.5,-3.6),(0,.95,0),75),((.55,1.80,.95),(0,1.70,.03),62),((0,1.5,-2.2),(0,1.3,0),75),((.9,.55,.9),(.14,.35,.03),55),((.95,1.25,-.75),(.45,1.12,0),50),((-.55,1.9,-.9),(0,1.68,0),62)]): cam(p,a,l); shot(f'/tmp/c{k}.png'); im.append(Image.open(f'/tmp/c{k}.png').convert('RGB'))
w=Image.new('RGB',(560*4,1800)); [w.paste(m,(k%4*560,k//4*900)) for k,m in enumerate(im)]; w.save('/tmp/turn.png')
