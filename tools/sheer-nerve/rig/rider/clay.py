import bpy,numpy as np,sys,math
from mathutils import Vector
def setup(W,H,sam=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=sam; s.cycles.use_denoising=False; s.render.resolution_x=W; s.render.resolution_y=H; s.render.film_transparent=False; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.68,.74,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
    l=bpy.data.lights.new('s','SUN'); l.energy=3; l.angle=.03; o=bpy.data.objects.new('s',l); o.rotation_euler=(math.radians(48),0,math.radians(35)); s.collection.objects.link(o); return s
def mesh(n,v,i,col=(.6,.6,.6)):   # y-up +z forward -> blender z-up, -y forward
    v=np.stack([v[:,0],-v[:,2],v[:,1]],-1); m=bpy.data.meshes.new(n); m.from_pydata(v.tolist(),[],i.tolist()); m.shade_smooth(); mt=bpy.data.materials.new(n); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*col,1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.6; m.materials.append(mt); o=bpy.data.objects.new(n,m); bpy.context.scene.collection.objects.link(o); return o
def cam(pos,at,lens=50,ortho=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); f=lambda p:Vector((p[0],-p[2],p[1])); o.location=f(pos); o.rotation_euler=(f(at)-f(pos)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; bpy.context.scene.camera=o
def shot(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
COL=dict(wrap=(.75,.12,.02),jersey=(.03,.10,.62),shorts=(.07,.075,.09),waist=(.03,.03,.03),leg=(.03,.03,.04),guard=(.3,.3,.32),shoe=(.12,.12,.13),glove=(.05,.05,.06),helmet=(.8,.8,.8),peak=(.75,.75,.75),frame=(.8,.25,.03),lens=(.6,.35,.05),strap=(.03,.03,.03),face=(.5,.33,.24))
if __name__=='__main__':
    z=np.load(sys.argv[1]); s=setup(560,900,10)
    for n in COL:
        if n+'_v' not in z: continue
        v,i=z[n+'_v'],z[n+'_i']; mesh(n,v,i,COL[n])
        if n in('leg','guard','shoe','glove'): mesh(n+'R',v*np.array([-1,1,1]),i[:,::-1],COL[n])
    from PIL import Image
    im=[]
    for k,(p,a,l) in enumerate([((0,1.15,4.6),(0,.95,0),75),((2.9,1.5,3.2),(0,.95,0),75),((-2.6,1.5,-3.6),(0,.95,0),75),((.55,1.80,.95),(0,1.70,.03),62),((.95,1.75,-.25),(0,1.70,.03),62),((.9,.55,.9),(.14,.35,.03),55),((.95,1.25,.75),(.45,1.12,0),50),((-.55,1.9,-.9),(0,1.68,0),62)]): cam(p,a,l); shot(f'/tmp/c{k}.png'); im.append(Image.open(f'/tmp/c{k}.png').convert('RGB'))
    w=Image.new('RGB',(560*4,1800)); [w.paste(m,(k%4*560,k//4*900)) for k,m in enumerate(im)]; w.save(sys.argv[2])
