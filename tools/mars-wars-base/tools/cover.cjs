// node tools/shoot.cjs <outdir> tools/cover.cjs    title.png and square.png for the game folder
module.exports=async({open,snap})=>{for(const [w,h,n] of [[1200,630,'title'],[800,800,'square']]){const p=await open(w,h,false);
 await p.evaluate(()=>{const g=game;Math.random=()=>.4;g.demo();document.querySelector('.set').style.display='none';document.querySelector('.mast p').style.maxWidth='13em';for(let i=0;i<40;i++)g.loop(.05)});await snap(p,n);await p.close()}};
