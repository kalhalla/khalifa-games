python3 -c "
from PIL import Image
a=Image.open('store/cover-landscape-1920x1080.png').convert('RGB').resize((1280,720));b=Image.open('store/cover-portrait-800x1200.png').convert('RGB').resize((480,720));c=Image.open('store/cover-square-800x800.png').convert('RGB').resize((720,720))
o=Image.new('RGB',(2480,720));o.paste(a,(0,0));o.paste(b,(1280,0));o.paste(c,(1760,0));o.save('store/_sheet.png')"
