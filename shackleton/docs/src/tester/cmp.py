import sys,os
from PIL import Image,ImageDraw,ImageChops
a,b,out=sys.argv[1:4]; f=[x for x in sorted(os.listdir(a)) if os.path.exists(b+'/'+x)]; im=[]; ch=[]
for x in f:
    p,q=[Image.open(d+'/'+x).convert('RGB') for d in (a,b)]; h=ImageChops.difference(p,q).convert('L').histogram(); c=100*sum(h[13:])/sum(h)
    if c>0.5: ch.append('%s %.0f%%'%(x[3:-4],c))
    w,hh=p.size; o=Image.new('RGB',(w*2+6,hh+4)); o.paste(p,(0,0)); o.paste(q,(w+2,0)); ImageDraw.Draw(o).text((6,6),x[:-4]+'  before | after',fill=(255,220,120)); im.append(o)
C=2; w,h=im[0].size; R=-(-len(im)//C); o=Image.new('RGB',(w*C,h*R))
for i,m in enumerate(im): o.paste(m,(i%C*w,i//C*h))
o.save(out,quality=85); print('  changed pixels: '+(', '.join(ch) or 'none')); print('  before and after, side by side: '+out)
