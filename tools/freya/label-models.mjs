import {NodeIO,Accessor} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,join,prune,dedup,quantize,resample} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';
const [,,src,dst,ratio]=process.argv;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const d=await io.read(src);const r=d.getRoot(),buf=r.listBuffers()[0];
const J=r.listSkins()[0].listJoints().map(j=>j.getName()),main=r.listMaterials().find(m=>m.getName()=='Gouache'),piko=/Piko/.test(src);
for(const me of r.listMeshes())for(const p of me.listPrimitives()){const mn=p.getMaterial().getName();const C=p.getAttribute('COLOR_0'),P=p.getAttribute('POSITION'),W=p.getAttribute('WEIGHTS_0'),I=p.getAttribute('JOINTS_0'),n=P.getCount(),K=new Float32Array(n),e=[],w=[],q=[],o=[];
 for(let i=0;i<n;i++){C.getElement(i,e);W.getElement(i,w);I.getElement(i,q);P.getElement(i,o);let b=0;for(let k=1;k<4;k++)if(w[k]>w[b])b=k;const j=J[q[b]],[R,G,B]=e;let k=0;
  if(mn=='Gilt')k=8;else if(mn=='Ice steel')k=9;else if(mn=='Starlight')k=10;else if(mn=='Glaze')k=11;else if(mn=='Lantern')k=0;
  else if(/^Skate|^Shin/.test(j)&&o[1]<0.215){k=piko?(R>.8&&G>.8?0:4):(R>.7&&G<.6&&B<.2?8:4);}
  else if(piko){if(/^Ribbon/.test(j)||(j=='Chest'&&o[1]>.33&&R>.15&&R>B*2.2&&G<.25&&R>.3))k=5;else if(G>.35&&B>.35&&R<.5)k=14;else if(B>R*.8&&B>G*1.5)k=13;else if(j=='Head'&&R>.6&&G>.5)k=15;}
  else{if(/^Ribbon/.test(j)||(j=='Chest'&&o[1]>.80&&R>G*2.5))k=5;else if(/^(Hem|Chest|Sleeve|Hips|Forearm)/.test(j)&&R>.6&&G>.55)k=2;else if(/^Mitten/.test(j)||(/^Forearm/.test(j)&&B>R))k=6;else if(j=='Head'||j=='Smile')k=(R>G*1.35&&B<R*.16)?3:12;else if(/^(Hem|Chest|Sleeve|Forearm)/.test(j)&&R>G*2.2)k=1;else if(/^(Shin|Thigh|Hips)/.test(j))k=7;}
  K[i]=k;}
 p.setAttribute('_KIND',d.createAccessor().setType(Accessor.Type.SCALAR).setArray(K).setBuffer(buf));if(mn!='Lantern')p.setMaterial(main);}
await MeshoptSimplifier.ready;
await d.transform(dedup(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:0.0015}),join(),resample(),prune(),quantize({pattern:/^(NORMAL|COLOR_0|WEIGHTS_0|JOINTS_0)$/,quantizeNormal:10,quantizeColor:12,quantizeWeight:8}));
await io.write(dst,d);for(const me of r.listMeshes())for(const p of me.listPrimitives())console.log(dst,p.getMaterial().getName(),p.getIndices().getCount()/3,p.listSemantics().join());
