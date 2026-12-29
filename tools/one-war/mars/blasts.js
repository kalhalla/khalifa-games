// One War's own gunfire and blasts. build.mjs drops this into Mars Wars' boom.mjs inside KINDS, so it can use the helpers there.
  gunfire(t,x,y,z,k,e){const d=e.dir||{x:0,z:1},g=groundAt(x,z);star(t,x,y,z,2.1*k,.11,0xffa030,.6);flat(t,x,g+.1,z,6*k,.25,0xff9040,.55,1)
   for(let i=0;i<7;i++)lobe(t+i*.012,x,y,z,d.x*(.6+i*.75)*k+RR(-.45,.45)*k,RR(.1,.7)*k,d.z*(.6+i*.75)*k+RR(-.45,.45)*k,RR(.8,1.5),.28*k,RR(.55,1.05)*k,.7,5,i%2?CREAM:GREY,i<3?.14:0,.4)
   for(let i=0;i<5;i++)streak(t,x,y,z,d.x*RR(9,17)+RR(-3,3),RR(0,4),d.z*RR(9,17)+RR(-3,3),RR(.15,.3),.13*k,1.8*k)
   skirt(t,x,z,8,.6*k,2*k,.62*k,1)},
  // a gun shell going home
  strike(t,x,y,z,k,e){const g=groundAt(x,z),q=sqrt(k)
   star(t,x,y,z,3*k,.12);flat(t,x,g+.1,z,10*k,.45,0xff8a38,.6,1);flat(t,x,g+.08,z,6.5*k,.42,0xf0d2aa,.4,2)
   fireball(t,x,y,z,7,1.35*k,1.4,.5)
   for(let i=0;i<5;i++)lobe(t+.1+i*.08,x,y,z,RR(-.7,.7)*k,(1.1+i*.8)*k,RR(-.7,.7)*k,RR(1.7,2.6),.45*k,RR(.85,1.35)*k,1.1*k,1.9,pick([SOOT,SOOT2,SOOT3]),.35-.05*i,.8)
   for(let i=0;i<4;i++){const a=R()*6.283;lobe(t,x,g+.2,z,cos(a)*1.3*k,RR(1.2,3)*k,sin(a)*1.3*k,RR(.9,1.4),.3*k,RR(.6,.95)*k,.1,3.4,i%2?EARTH:EARTH2)}
   for(let i=0;i<6;i++){const a=R()*6.283,v=RR(2,6)*q;chip(t,x,y,z,cos(a)*v,RR(5,11)*q,sin(a)*v,RR(3,5),RR(.2,.5)*k,RR(.12,.3)*k,RR(.2,.45)*k,g,pick([0x4a3f47,0x7a4c36,0x5a3a34]),.5)}
   sparks(t,x,y,z,11,16*q,.5,.12*k,2.2*k);skirt(t,x,z,12,.5*k,3.4*k,.8*k,1.2);quake(t,x,z,.14*k)},
  // big gun, rockets and bombs. Flash, shock, rolling fire, earth thrown up, then a dark column that leans off on the wind
  heavy(t,x,y,z,k,e){const g=groundAt(x,z),q=sqrt(k)
   star(t,x,g+1.2*k,z,5.4*k,.13);star(t+.05,x,g+1.6*k,z,3.6*k,.12,0xffc860);flat(t,x,g+.12,z,19*k,.8,0xff7c30,.62,1);flat(t,x,g+.08,z,13*k,.6,0xf4dab4,.42,2)
   for(let i=0;i<6;i++){const a=i*1.05+R();lobe(t,x,g+.8*k,z,cos(a)*1.1*k,RR(.6,2.4)*k,sin(a)*1.1*k,RR(1.5,2.1),.9*k,RR(1.5,2.1)*k,.9*k,4.5,pick([SOOT,SOOT2]),RR(1,1.35),1)}
   fireball(t+.02,x,g+.7*k,z,12,2.5*k,2.5,.85,1.05)
   for(let i=0;i<11;i++){const a=R()*6.283,u=i/11;lobe(t+u*.08,x,g+.2,z,cos(a)*(2.8-1.9*u)*k,(1.8+6.2*u)*k,sin(a)*(2.8-1.9*u)*k,RR(1.4,2.3),.45*k,(1.45-.6*u)*k,.1,3.1,pick([EARTH,EARTH2,EARTH]))}
   for(let i=0;i<9;i++)lobe(t+.18+i*.13,x,g+k,z,RR(-1.1,1.1)*k,(1.8+i*1.05)*k,RR(-1.1,1.1)*k,RR(3,4.4),.8*k,RR(1.5,2.5)*k,1.5*k,1.3,pick([SOOT,SOOT,SOOT2,SOOT3]),max(0,.95-.12*i),1)
   skirt(t+.03,x,z,30,1.2*k,7.4*k,1.35*k,2.1,2.4,[TAN,TAN2,TAN,EARTH],.09)
   sparks(t,x,g+.6*k,z,24,25*q,.75,.16*k,3.2*k,.4)
   for(let i=0;i<14;i++){const a=R()*6.283,v=RR(1,5)*q;streaks.add(x,g+k,z,t+.1+R()*.5,cos(a)*v,RR(3,8)*q,sin(a)*v,RR(1.1,2.2),.15*k,0,2.2,2,0xffa83c,.9,R(),0)}
   for(let i=0;i<5;i++){const a=(i+R())*1.257,v=RR(4,8.5)*q;thrown(t+.02,x,g+.6*k,z,cos(a)*v,RR(7,13)*q,sin(a)*v,RR(.35,.7)*k,pick([0x5a3a34,0x7a4c36,0x4a3f47]),.8,D<230?8:4,1,.75*k)}
   for(let i=0;i<12;i++){const a=R()*6.283,v=RR(2,7.5)*q;chip(t,x,g+.5,z,cos(a)*v,RR(6,14)*q,sin(a)*v,RR(4,6),RR(.25,.75)*k,RR(.2,.45)*k,RR(.25,.65)*k,g,i%3?0x7a4c36:0x5a3a34)}
   burner(t+.5,x,g+.2,z,.62*k,2.6,(x*13+z*7)|0);quake(t,x,z,.42*k,.65)},
