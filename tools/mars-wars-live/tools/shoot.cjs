// node tools/shoot.cjs <outdir>   plays the built page in Chrome (software 3D, slow) and takes pictures
const path=require('path'),fs=require('fs');let pw;for(const p of ['playwright-core','/opt/npm-tools/node_modules/playwright-core'])try{pw=require(p);break}catch{}
const OUT=process.argv[2]||'/tmp/rt',PAGE='file://'+(process.env.PAGE||path.join(__dirname,'../dist/index.html'));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errs=[];
 const open=async(w,h,touch,hash='')=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.addInitScript(()=>{window.CAPTURE=1});const t=Date.now();await p.goto(PAGE+hash);await p.waitForFunction('window.ready',null,{timeout:180000});console.log('loaded in',Date.now()-t,'ms');return p};
 const snap=async(p,n)=>{await p.evaluate(()=>{for(let i=0;i<3;i++)game.loop(.016)});await p.screenshot({path:`${OUT}/${n}.png`});console.log(n)};
 await require(path.resolve(process.argv[3]||path.join(__dirname,'scenes.cjs')))({open,snap,errs});
 console.log('errors:',errs.length?[...new Set(errs)].slice(0,6):'none');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
