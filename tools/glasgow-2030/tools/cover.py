from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import glob,os
f=[p for p in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Bold' in p and ('Inter' in p or 'Liberation' in p and 'Sans-Bold.' in p or 'DejaVuSans-Bold.' in p)];print(f[:3]);F=sorted(f,key=lambda p:('Inter' not in p,'Liberation' not in p))[0]
im=ImageEnhance.Contrast(Image.open('shots/c1.png').convert('RGB')).enhance(1.16)
g=Image.new('L',(1,630));[g.putpixel((0,y),max(0,min(215,int((y-330)*.95)))) for y in range(630)]
t=Image.composite(Image.new('RGB',im.size,(12,22,35)),im,g.resize(im.size));d=ImageDraw.Draw(t)
d.text((54,470),'Hold the East End',font=ImageFont.truetype(F,88),fill=(255,255,255));d.text((58,568),'Glasgow, winter 2030',font=ImageFont.truetype(F,30),fill=(242,193,78))
t.save('../../glasgow-2030/title.png',optimize=True);im.crop((230,0,860,630)).resize((800,800)).save('../../glasgow-2030/square.png',optimize=True)
