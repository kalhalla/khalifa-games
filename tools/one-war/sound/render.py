#!/usr/bin/env python3
"""Mixes One War's sound effects and score from CC0 recordings into one-war/snd/*.mp3.
python3 render.py <dir>   where <dir> holds: npm/game-sound-effects-0.2.6 (Kenney's packs), npm/fastmotion-sfx-0.7.0 (SFX Kit by Wyzowl), v (VSCO 2 CE)"""
import glob,os,subprocess,sys
import numpy as np
from scipy.signal import butter,sosfilt
S=sys.argv[1];OUT=os.path.dirname(os.path.abspath(__file__))+'/../../../one-war/snd/';SR=44100
K=S+'/npm/game-sound-effects-0.2.6/package/public/sounds/';W=S+'/npm/fastmotion-sfx-0.7.0/package/sounds/';V=S+'/v/';V1=V+'VSCO 1 Percussion/'
FR=os.path.dirname(os.path.abspath(__file__))+'/../../../freya/snd/'
C={}
def load(p):
    if p not in C:
        g=[p] if os.path.exists(p) else glob.glob(p+'.*') or glob.glob(os.path.dirname(p)+'/**/'+os.path.basename(p)+'.*',recursive=True)
        assert g,p
        r=subprocess.run(['ffmpeg','-v','error','-i',g[0],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True);x=np.frombuffer(r.stdout,'f4').astype(float);assert len(x),p
        i=np.argmax(np.abs(x)>.02*np.abs(x).max());C[p]=x[max(0,i-60):]/np.abs(x).max()
    return C[p]
def sp(x,r):  # play faster (r>1) or slower: pitch and length together
    n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def f(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi:x=sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
def cut(x,s,fade=.3):
    x=x[:int(s*SR)].copy();n=min(len(x),int(fade*SR));x[-n:]*=np.linspace(1,0,n)**2;return x
def mix(*L):
    n=max(int(t*SR)+len(x) for x,g,t in L);o=np.zeros(n)
    for x,g,t in L:i=int(t*SR);o[i:i+len(x)]+=x*g
    return o
def drive(x,k):return np.tanh(x*k)/np.tanh(k)
def loud(x,rms,peak=.95):  # match by loudest tenth of a second, then hold the peak with soft limiting
    w=int(.1*SR);p=np.sqrt(np.convolve(x*x,np.ones(w)/w,'same').max());x=x*rms/p;return np.tanh(x/peak*1.0)*peak if np.abs(x).max()>peak*.8 else x
def share(x):
    F=np.abs(np.fft.rfft(x))**2;q=np.fft.rfftfreq(len(x),1/SR);return F[q>220].sum()/F.sum()
def phone(x,want=.45):  # a phone cannot play deep bass: grow overtones from it, then tilt until enough of the sound lies where a phone can play it
    lo=f(x,None,240);h=f(np.tanh(lo/np.abs(lo).max()*5)+.5*np.abs(lo)/np.abs(lo).max(),260,2200);x=x+h*np.sqrt((lo**2).mean()/((h**2).mean()+1e-12))*.45
    for _ in range(14):
        if share(x)>=want:break
        x=x-.22*f(x,None,200,1)
    return x
def save(n,x,rms=.3,q=5):
    if n not in('m0','m1','m2','m3','wind','click','radio','warn'):x=phone(x)
    if n=='m1':x=phone(x,.5)
    x=loud(x,rms);x=x*1.;m=int(.004*SR);x[-m:]*=np.linspace(1,0,m)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a',str(q),'-ar','44100',OUT+n+'.mp3'],input=x.astype('f4').tobytes(),check=True)
    print('%-9s %5.2fs peak %.2f over 220Hz %3d%% %4dKB'%(n,len(x)/SR,np.abs(x).max(),100*share(x),os.path.getsize(OUT+n+'.mp3')//1024))
k=lambda p:load(K+p);w=lambda p:load(W+p);v=lambda p:load(V+p)
sci='sci-fi-sounds/';imp='impact-sounds/'
os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(7);air=lambda s:rng.normal(size=int(s*SR))*.3
# ---------------- effects
def effects():
    drum=lambda n:load(V1+'drums/other/ethnic/giant/'+n)
    for i,(a,b,c,r) in enumerate([(0,0,0,.92),(2,1,2,.84),(4,0,4,1.0)]):
        save('blast%d'%(i+1),cut(drive(mix((sp(k(sci+'explosionCrunch_00%d'%a),r),.9,0),(sp(k(sci+'lowFrequency_explosion_00%d'%b),1.1),.9,0),(w('impact-heavy-hard'),.5,0),(f(k(imp+'impactMining_00%d'%c),500),.18,.22),(f(k(imp+'impactMining_00%d'%((c+1)%5)),700),.12,.38)),1.8),1.7,.7),.34)
    save('bomb',cut(drive(mix((sp(k(sci+'explosionCrunch_003'),.72),1,0),(k(sci+'lowFrequency_explosion_001'),1,0),(w('cinematic-slam-massive'),.5,0),(f(k(imp+'impactMining_001'),500),.2,.3),(f(k(imp+'impactPlate_heavy_002'),400),.14,.42)),2.2),2.3,1),.4)
    save('cannon',cut(drive(mix((sp(k(sci+'explosionCrunch_001'),1.15),.8,0),(w('boom-hit-strong'),.9,0),(sp(drum('EthnicLargeStick_rimshot_1'),1.1),.6,0),(sp(k(imp+'impactMetal_heavy_001'),.6),.35,.05),(f(sp(k(imp+'impactPlate_heavy_001'),.6),200),.2,.32)),2),1.6,.7),.36)
    for i in range(3):save('shot%d'%(i+1),cut(drive(mix((sp(k(sci+'explosionCrunch_00%d'%(i+1)),2.5+.25*i),.8,0),(sp(drum('EthnicLargeStick_rimshot_%d'%(i+1)),1.7),.9,0),(sp(w('impact-medium-hard'),1.3),.5,0)),1.7),.32,.2),.24)
    save('rocket',cut(mix((f(sp(w('whoosh-medium-hard'),.8),150),.9,0),(sp(k(sci+'explosionCrunch_002'),1.8),.5,0),(f(sp(w('whoosh-fast-hard'),.9),200),.5,.16)),.9,.3),.25)
    for i,(a,b) in enumerate([(0,1),(3,2),(4,0)]):
        save('wreck%d'%(i+1),cut(drive(mix((sp(k(sci+'explosionCrunch_00%d'%a),1.25),.8,0),(sp(k(imp+'impactMetal_heavy_00%d'%b),.62),.8,.02),(sp(k(imp+'impactPlate_heavy_00%d'%a),.75),.45,.13),(sp(k(imp+'impactTin_medium_00%d'%b),.7),.25,.34),(sp(k(imp+'impactMetal_medium_00%d'%a),.8),.2,.52)),1.6),1.3,.5),.32)
    for i in range(4):
        save('step%d'%(i+1),cut(mix((sp(k(imp+'impactSoft_heavy_00%d'%i),.7),1,0),(f(sp(k(imp+'impactMetal_heavy_00%d'%i),.55+.03*i),150,2600),.32,.01),(sp(drum('hand/EthnicLargeHand_hit_mp_%d'%(i%4+1)),1.25),.5,0),(f(k('rpg-audio/footstep0%d'%i),1500),.14,.03)),.42,.2),.26)
    for i in range(3):save('tread%d'%(i+1),cut(mix((sp(k(imp+'impactMetal_medium_00%d'%i),.7),.5,0),(sp(k(imp+'impactSoft_medium_00%d'%i),.85),1,0)),.26,.14),.2)
    save('ram',cut(drive(mix((w('whoosh-fast-hard'),.35,0),(sp(k(imp+'impactMetal_heavy_003'),.55),.7,.05),(sp(k(imp+'impactPunch_heavy_001'),.7),.9,.05),(w('impact-heavy-firm'),.6,.05)),1.7),.9,.4),.33)
    save('whiff',cut(sp(w('whoosh-fast-hard'),.75),.6,.3),.2)
    save('grab',cut(mix((sp(w('mechanical-latch-heavy'),.8),.8,0),(sp(k(imp+'impactMetal_heavy_002'),.75),.5,.03)),.55,.25),.25)
    save('plant',cut(mix((sp(k(imp+'impactPlate_heavy_003'),.7),.8,0),(w('impact-deep-firm'),.6,0),(w('mechanical-ratchet-heavy'),.5,.2),(sp(w('mechanical-lock-heavy'),.8),.8,.62)),1.2,.3),.3)
    save('unbolt',cut(mix((w('mechanical-ratchet-heavy'),.8,0),(sp(k(imp+'impactMetal_heavy_004'),.8),.6,.36)),.9,.3),.26)
    save('hook',cut(mix((sp(k('rpg-audio/metalLatch'),.8),.7,0),(sp(k(imp+'impactMetal_medium_004'),.7),.6,.04)),.5,.2),.23)
    save('land',cut(drive(mix((sp(k(imp+'impactWood_heavy_002'),.6),.6,0),(sp(k(imp+'impactMetal_heavy_000'),.5),.6,0),(w('impact-deep-hard'),.8,0)),1.5),.9,.4),.32)
    for i in range(2):save('wall%d'%(i+1),cut(drive(mix((sp(k(imp+'impactPlate_heavy_00%d'%(i*3)),.6),.8,0),(sp(k(imp+'impactMining_00%d'%i),.8),.6,.01),(w('impact-deep-firm'),.5,0)),1.4),.7,.3),.28)
    save('collapse',cut(drive(mix((sp(k(sci+'explosionCrunch_003'),.8),.6,0),(w('cinematic-slam-big'),.6,0),*[(sp(k(imp+'impact%s_00%d'%(['Plate_heavy','Mining','Metal_heavy'][i%3],i%5)),.6+.05*i),.5-.03*i,.06+.13*i) for i in range(9)]),1.6),2,.7),.36)
    save('cash',cut(mix((k('rpg-audio/handleCoins'),.8,0),(k('rpg-audio/handleCoins2'),.6,.12)),.8,.3),.2)
    save('warn',cut(mix(*[(f(np.sign(np.sin(2*np.pi*q*np.arange(int(.17*SR))/SR))*np.linspace(1,.6,int(.17*SR)),300,2400),.5,.2*i) for i,q in enumerate((620,466,620,466))]),.9,.1),.15)
    save('radio',cut(mix((f(air(.05),900,3200),1,0),(np.sin(2*np.pi*1150*np.arange(int(.07*SR))/SR)*.35,1,.045),(f(air(.07),900,3200),.8,.12)),.2,.03),.12)
    save('fall',cut(f(sp(w('faller-1s-strong'),1.05),200),1.1,.12),.22)
    save('fling',cut(mix((sp(w('swish-hard'),.55),.8,0),(w('whoosh-medium-hard'),.5,.05)),.9,.4),.24)
    save('steal',cut(mix((sp(w('faller-1s-soft'),1.2),.7,0),(sp(k(imp+'impactBell_heavy_002'),.7),.3,0)),1.1,.4),.22)
    save('down',cut(mix((sp(k(sci+'forceField_002'),.6) if glob.glob(K+sci+'forceField_002*') else sp(w('faller-1s-strong'),.8),.6,0),(sp(k(imp+'impactMetal_heavy_001'),.45),.7,.25)),1.4,.5),.28)
    save('click',cut(w('click-button-firm'),.15,.05),.13)
    # loops: cross-faded onto themselves so the ends meet
    def loop(x,s,xf=.25):
        n=int(s*SR);m=int(xf*SR);x=np.tile(x,int(np.ceil((n+m)/len(x))) )[:n+m];y=x[:n].copy();t=np.linspace(0,1,m);y[:m]=y[:m]*np.sqrt(t)+x[n:n+m]*np.sqrt(1-t);return wrap(y)
    save('motor',loop(f(sp(k(sci+'spaceEngineLow_001'),.9),50,900),2.4),.15)
    save('rotor',loop(f(sp(k(sci+'engineCircular_002'),1.3),180),1.6),.17)
    n=int(8*SR);t=np.arange(n)/SR;g=f(air(10),180,900,1);g=g[SR//2:];save('wind',wrap(xfade(g,8,.8)*(.6+.25*np.sin(2*np.pi*t/8)+.15*np.sin(2*np.pi*t*3/8+1))),.1,7)
def xfade(x,s,xf):
    n=int(s*SR);m=int(xf*SR);y=x[:n].copy();t=np.linspace(0,1,m);y[:m]=y[:m]*np.sqrt(t)+x[n:n+m]*np.sqrt(1-t);return y
PAD=int(.1*SR)
def wrap(y):return np.concatenate([y[-PAD:],y,y[:PAD]])  # a tenth of a second of overlap each end; the page loops from .1 s for the exact length
# ---------------- score: D minor, 100 beats a minute, 8 bars, four layers that play together
BPM=100;BEAT=60/BPM;BARS=8;L=int(BARS*4*BEAT*SR)
def f0(x,lo=28,hi=420):
    a=x[int(.12*SR):int(.12*SR)+16384];a=a-a.mean();F=np.fft.rfft(a*np.hanning(len(a)),1<<17);fr=np.fft.rfftfreq(1<<17,1/SR);P=np.abs(F);best=None
    c=np.exp(np.arange(np.log(lo),np.log(hi),.002));h=sum(np.interp(c*n,fr,P)/n**.4 for n in range(1,9))-.5*sum(np.interp(c*(n-.5),fr,P)/n**.4 for n in range(1,9));return c[np.argmax(h)]
def bank(pat,lo,hi):
    B=[]
    for p in sorted(glob.glob(pat.replace('[','[[]'))):
        x=load(p);B.append((f0(x,lo,hi),x,os.path.basename(p)))
    return B
def note(B,q,i=0):
    d=sorted(B,key=lambda b:abs(np.log(b[0]/q)));c=[b for b in d if abs(np.log(b[0]/d[0][0]))<.03];b=c[i%len(c)];return sp(b[1],q/b[0])
hz=lambda m:440*2**((m-69)/12)
def put(o,x,beat,g,maxs=None,fade=.05):
    if maxs:x=cut(x,maxs,fade)
    i=int(beat*BEAT*SR)%L
    while len(x):n=min(len(x),L-i);o[i:i+n]+=x[:n]*g;x=x[n:];i=0
def room(o,g=.22):  # a big hall, wrapped round so the loop has its own tail
    n=int(1.8*SR);r=np.random.default_rng(3);h=f(r.normal(size=n)*np.exp(-np.arange(n)/SR*3.2),150,4200,1);h/=np.sqrt((h**2).sum());m=len(o);H=np.zeros(m);H[:n]=h
    return o+g*np.fft.irfft(np.fft.rfft(o)*np.fft.rfft(H),m)
def score():
    giant=lambda n:load(V1+'drums/other/ethnic/giant/'+n);r=np.random.default_rng(11)
    spic=bank(V+'Strings/Solo Contrabass/Spic/*_v1_*.wav',28,200);sus=bank(V+'Strings/Solo Contrabass/SusVib/*_v3_*.wav',28,200);tb=bank(V+'Brass/Tenor Trombone/sus/*_v3_*.wav',50,420)
    print('tuning',[(n[-16:-4],round(q,1)) for q,_,n in tb][:12]);print('bass',[(n[8:-8],round(q,1)) for q,_,n in sus])
    roots=[38,38,34,34,31,36,33,33];A=np.zeros(L);B=np.zeros(L);D=np.zeros(L);E=np.zeros(L)
    strs={57:'cello-D3',62:'strings-D4',69:'strings-A4',65:'strings-Fs4',64:'strings-Fs4',61:'strings-D4',58:'strings-B3',60:'strings-B3',55:'strings-G3',67:'strings-A4',70:'strings-A4'}
    NAT={'cello-D3':50,'strings-D4':62,'strings-A4':69,'strings-Fs4':66,'strings-B3':59,'strings-G3':55}
    CH=[(62,65,69),(62,65,69),(58,65,70),(58,65,70),(55,62,70),(60,64,67),(57,61,69),(57,61,64)]
    for b in range(BARS):
        m=roots[b]
        # A: held bass and a cold high string line
        if b in(0,2,4,5,6):
            for u in(12,):
                n=4 if b in(4,5) else 8;x=note(sus,hz(m+u));x=np.tile(x,1)[:int((n*BEAT+.4)*SR)];e=np.ones(len(x));q=int(.35*SR);e[:q]=np.linspace(0,1,q);e[-q:]=np.linspace(1,0,q);put(A,x*e,b*4,.5)
        for c in CH[b][:2]:
            s=strs[c];x=sp(load(FR+s+'.mp3'),2**((c-NAT[s])/12));x=x[:int(5*BEAT*SR)];e=np.minimum(1,np.arange(len(x))/(.6*SR))*np.minimum(1,(len(x)-np.arange(len(x)))/(.5*SR));put(A,f(x*e,200),b*4,.13)
        # B: the walk. Giant drum and short basses
        for t,g,n in[(0,1,'mallet/EthnicLargeMallet_hit_ff_1.wav'),(1.5,.5,'hand/EthnicLargeHand_hit_f_1.wav'),(2.5,.62,'hand/EthnicLargeHand_hit_f_2.wav'),(3.5,.4,'hand/EthnicLargeHand_hit_mp_1.wav')]:put(B,giant(n),b*4+t,g*.8,1.6,.5)
        pat=[0,0,3,0,7,0,8,7] if m in(38,31) else [0,0,4,0,7,0,4,7]
        for i,p in enumerate(pat):put(B,note(spic,hz(m+12+p),i),b*4+i*.5,(.62 if i%2==0 else .42)*(1+.06*r.normal()),.42,.1)
        # D: the machine. Sticks, brake drum, basses an octave up in sixteenths
        for i in range(16):
            if i%4!=0 or 1:put(D,giant('sticks/EthnicLargeSticks_hit_%s.wav'%('mf_1' if i%4==0 else ['p_1','mp_1','ppp_1'][i%3])),b*4+i*.25,(.5 if i%4==0 else .24)*(1+.1*r.normal()),.5,.2)
            put(D,note(spic,hz(m+24+(pat[(i//2)%8] if i%2==0 else 0)),i),b*4+i*.25,(.3 if i%4==0 else .17),.2,.08)
        for t in(1,3):put(D,load(V+'Percussion/BrakeDrum1_Hammer_v3_Sum.wav'),b*4+t,.3,.7,.3)
        if b%2:put(D,load(V+'Percussion/Anvil_Hit1_v2_Sum.wav'),b*4+3.5,.13,.8,.4)
        # E: the danger. Low brass, bass drum, cymbal
        for u,g in((12,.5),(19 if m!=33 else 19,.36),(24,.3)):
            x=note(tb,hz(m+u));n=int((3.3*BEAT)*SR);x=x[:n];e=np.minimum(1,np.arange(len(x))/(.05*SR))*np.minimum(1,(len(x)-np.arange(len(x)))/(.25*SR))*np.linspace(.75,1.1,len(x));put(E,x*e,b*4,g)
            if b%2:put(E,cut(note(tb,hz(m+u+(1 if u==24 else 0))),.3,.1),b*4+3.5,g*.9)
        for t,g in((0,1),(.75,.5),(1.5,.8),(2,.6),(3,.8),(3.5,.5)):put(E,load(V1+'drums/bass/bdrum_%s_1.wav'%('fff' if g==1 else 'ff')),b*4+t,g*.6,1.2,.5)
        if b in(0,4):put(E,load(V1+'varMetal/Cymbals/susp/susp_hit_hardmall_f.wav'),b*4,.22,3,1.5)
    put(A,load(V1+'varMetal/Gong/gong_hit_mp.wav'),0,.35,8,3);put(E,load(V+'Percussion/Snare2-rollSN_v5_rr1_Sum.wav'),30,.28,1.2,.1)
    for n,o,g,l in(('m0',A,.35,.13),('m1',B,.2,.23),('m2',D,.16,.17),('m3',E,.2,.23)):save(n,wrap(room(o,g)),l,6)
    # one-off phrases
    def phrase(notes,drums,s):
        o=np.zeros(int(s*SR));
        def p(x,t,g):i=int(t*SR);x=x[:len(o)-i];o[i:i+len(x)]+=x*g
        for t,m,g,d in notes:p(cut(note(tb,hz(m)),d,.25),t,g)
        for t,n,g in drums:p(load(V1+n),t,g)
        z=np.zeros(len(o)+SR);z[:len(o)]=o;return cut(room(z,.3),s,.8)
    big='drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_2.wav';bd='drums/bass/bdrum_fff_2.wav'
    save('wave',phrase([(0,38+12,.5,.5),(0,45+12-12,.4,.5),(.45,50,.5,1.6),(.45,57,.4,1.6),(.45,41,.4,1.6)],[(0,big,.8),(.45,big,1),(.45,bd,.8)],2.4),.27)
    save('win',phrase([(0,50,.4,.3),(.3,50,.4,.3),(.6,57,.45,.5),(1.1,55,.4,.4),(1.5,50,.4,3),(1.5,54,.45,3),(1.5,57,.45,3),(1.5,62,.4,3)],[(0,big,.6),(.6,big,.7),(1.5,big,1),(1.5,bd,.9),(1.5,'varMetal/Cymbals/susp/susp_hit_hardmall_fff.wav',.3)],4.6),.27)
    save('lose',phrase([(0,50,.4,.9),(0,53,.35,.9),(.9,48,.4,.9),(.9,51,.35,.9),(1.8,38,.5,3),(1.8,45,.45,3),(1.8,41,.4,3)],[(0,big,.6),(.9,big,.6),(1.8,bd,1),(1.8,'varMetal/Gong/gong_hit_f.wav',.5)],4.8),.27)
if 'score' not in sys.argv[2:]:effects()
if 'effects' not in sys.argv[2:]:score()
