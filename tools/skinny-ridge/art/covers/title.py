"""The title as a sticker: slanted, striped like the rock, with a thick dark edge. title.png on nothing, 2400 wide.  python3 title.py OUT [tilt degrees] [wide]: wide puts it all on one line"""
import sys, re, pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; font=re.search(r'@font-face\{font-family:Anton;src:url\((data:[^)]*)\)',(ROOT/'base'/'index.html').read_text())[1]; tilt=sys.argv[2] if len(sys.argv)>2 else '-8'; wide='wide' in sys.argv
WD=4200 if wide else 2600
HTML='''<style>@font-face{font-family:Anton;src:url(%s)}html,body{margin:0;background:transparent}</style><canvas id=c width=@W height=1900></canvas><script>
window.go=async()=>{await document.fonts.load('500px Anton');const c=document.getElementById('c').getContext('2d'),NAVY='#0b1236';
const wide=%s;
const word=(x,t,px,py,size,fill,mode,lw)=>{x.font=size+'px Anton';x.letterSpacing='10px';x.textBaseline='alphabetic';x.lineJoin='round';if(mode){x.lineWidth=lw;x.strokeStyle=fill;x.strokeText(t,px,py)}x.fillStyle=fill;x.fillText(t,px,py)};
const S=620,x0=330,y1=760,y2=1365;const probe=c;probe.font=S+'px Anton';probe.letterSpacing='10px';const w1=probe.measureText('SKINNY').width,w2=probe.measureText('RIDGE').width;
const bands=(x,top,h,cols)=>{const g=x.createLinearGradient(0,top,0,top+h);let a=0;for(const[k,q]of cols){g.addColorStop(a,q);a=k;g.addColorStop(a,q)}return g};
const cap=S*.865;const A=bands(c,y1-cap,cap,[[.24,'#fff6e6'],[.47,'#ffe6c2'],[.55,'#ff8a1e'],[.64,'#ffdcae'],[1,'#ffc785']]),B=bands(c,(wide?y1:y2)-cap,cap,[[.22,'#fff6e6'],[.42,'#ffd75e'],[.50,'#ff9a14'],[.58,'#ffc933'],[.80,'#ff9a14'],[1,'#ff6a12']]);
const rx=wide?x0+w1+120:x0,ry=wide?y1:y2,bx=rx+w2+34,bw=wide?w1-w2-40:x0+w1-bx-6,bh=cap;
const all=(x,f,lw)=>{word(x,'SKINNY',x0,y1,S,f||A,!!f,lw);word(x,'RIDGE',rx,ry,S,f||B,!!f,lw);
 x.save();x.beginPath();x.roundRect(bx,ry-bh,bw,bh,26);if(f){x.lineWidth=lw;x.strokeStyle=f;x.stroke();x.fillStyle=f;x.fill()}else{x.fillStyle='#ff6a12';x.fill();x.translate(bx+bw/2,ry-bh/2);x.rotate(-Math.PI/2);x.textAlign='center';x.textBaseline='alphabetic';let s=bw*.80;x.font=s+'px Anton';x.letterSpacing='6px';const k=bh*.84/x.measureText('BMX').width;x.scale(k,1);x.fillStyle='#fff6e6';x.fillText('BMX',0,s*.865/2)}x.restore()};
c.translate(wide?2100:1300,950);c.rotate(%s*Math.PI/180);c.transform(1,0,-.17,1,0,0);c.translate((wide?-2100:-1300)+20,-950+(wide?200:-60));
for(let i=46;i>=0;i--){c.save();c.translate(i*.95,i*1.15);all(c,i>40?'#060a22':NAVY,64);c.restore()}
all(c,null)};</script>'''%(font,'true' if wide else 'false',tilt)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':WD,'height':1900}); g.set_content(HTML.replace('@W',str(WD))); g.evaluate('go()'); g.locator('#c').screenshot(path=sys.argv[1],omit_background=True); b.close()
from PIL import Image
im=Image.open(sys.argv[1]); im.crop(im.getbbox()).save(sys.argv[1]); print(Image.open(sys.argv[1]).size)
