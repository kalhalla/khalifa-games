module.exports=async({open,snap})=>{
 let p=await open(390,844,true);await snap(p,'01-title');
 await p.evaluate(()=>{game.start(0,1)});await snap(p,'02-start');
 // whole field, no fog
 for(let m=0;m<3;m++){await p.evaluate(m=>{game.start(m,1);game.G.s.fogOn=false;game.view.settle();game.view.jump(0,0,330)},m);await snap(p,'03-field-'+m)}
 await p.close();p=await open(1280,760,false);
 for(let m=0;m<3;m++){await p.evaluate(m=>{game.start(m,1);game.G.s.fogOn=false;game.view.settle();game.view.jump(-60,20,280)},m);await snap(p,'04-wide-'+m)}
};
