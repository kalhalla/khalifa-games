# contact sheets with readable labels; prints a line for any picture that is flat (blank)
import sys,json,os
from PIL import Image,ImageDraw,ImageFont,ImageStat
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
try:font=ImageFont.truetype(F,17);small=ImageFont.truetype(F,14)
except OSError:font=small=ImageFont.load_default()
for j in json.load(open(sys.argv[1])):
    rows=[];w=j['w']
    for r in j['rows']:
        ims=[]
        for f,a,b in r:
            if not os.path.exists(f):print('picture missing: '+a);continue
            i=Image.open(f).convert('RGB')
            if max(ImageStat.Stat(i).stddev)<4:print('picture is blank: '+j['title']+', '+a)
            if j['crop']:c=i.width;t=(i.height-int(c*1.15))//2;i=i.crop((0,t,c,t+int(c*1.15)))
            ims.append((i.resize((w,round(i.height*w/i.width)),Image.LANCZOS),a,b))
        if ims:rows.append(ims)
    if not rows:continue
    W=max(len(r) for r in rows)*(w+4);H=sum(max(i.height for i,_,_ in r)+44 for r in rows)
    o=Image.new('RGB',(W,H),(20,14,20));d=ImageDraw.Draw(o);y=0
    for r in rows:
        for n,(i,a,b) in enumerate(r):
            x=n*(w+4);o.paste(i,(x,y+42));d.text((x+5,y+3),a,font=font if d.textlength(a,font=font)<w-6 else small,fill=(255,240,210));d.text((x+5,y+23),b,font=small,fill=(127,224,207))
        y+=max(i.height for i,_,_ in r)+44
    o.save(j['out'])
