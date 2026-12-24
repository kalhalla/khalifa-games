import sys,os
from PIL import Image,ImageDraw,ImageFont
out,C,fs=sys.argv[1],int(sys.argv[2]),sys.argv[3:]
im=[Image.open(f).convert('RGB') for f in fs]; w,h=im[0].size; R=-(-len(im)//C); o=Image.new('RGB',(w*C,h*R)); d=ImageDraw.Draw(o)
try: F=ImageFont.load_default(18)
except TypeError: F=ImageFont.load_default()
for i,m in enumerate(im):
    x,y=i%C*w,i//C*h; o.paste(m,(x,y)); t=os.path.basename(fs[i])[:-4].replace('_',' '); d.rectangle([x,y,x+9*len(t)+14,y+24],fill=(0,0,0)); d.text((x+6,y+3),t,fill=(255,210,120),font=F)
o.save(out,quality=88)
