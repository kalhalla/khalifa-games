// Local stand-in for the ice-relay Worker, with the same rules, for testing play across devices.
// node qa/relay.mjs   then open dist/index.html?relay=ws://localhost:8787
import {WebSocketServer} from 'ws'
const rooms=new Map(),wss=new WebSocketServer({port:+process.env.PORT||8787})
let stats={msgs:0,dropped:0,max:0}
wss.on('connection',(ws,req)=>{
 const m=req.url.match(/^\/room\/([A-Z0-9]{4,8})$/);if(!m)return ws.close()
 const room=rooms.get(m[1])||rooms.set(m[1],new Set()).get(m[1]);if(room.size>=8)return ws.close()
 const id=Math.random().toString(16).slice(2,10),cast=t=>{for(const o of room)if(o!==ws)try{o.send(t)}catch{}}
 room.add(ws);cast(JSON.stringify({t:'join',id}))
 ws.on('message',(d,bin)=>{const msg=d.toString();stats.msgs++;stats.max=Math.max(stats.max,msg.length);if(bin||msg.length>600||(msg[0]!=='['&&msg[0]!=='{')){stats.dropped++;return};cast('{"f":"'+id+'","d":'+msg+'}')})
 ws.on('close',()=>{room.delete(ws);cast(JSON.stringify({t:'leave',id}))})
})
process.on('SIGTERM',()=>{console.log(JSON.stringify(stats));process.exit(0)})
console.log('relay on',wss.options.port)
