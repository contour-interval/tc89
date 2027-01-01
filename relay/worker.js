// The relay: lets two phones play in the same platoon. One of the phones runs the battle, and this only passes their messages on.
// It keeps nothing, knows no names and writes nothing down. A room exists for as long as somebody is connected to it.
//   /room/<room>?me=<id>   a WebSocket. A message is "<id it is for, or nothing>\n<text>" and goes to that one, or to everyone else in the room
//   /                      a copy of the game to try things out on, put together from one commit in the public repository (COMMIT)
import {DurableObject} from 'cloudflare:workers';

const SEATS=6,BIGGEST=262144,PER_SECOND=120;
export class Room extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.rate=new WeakMap();ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}
 async fetch(req){const me=new URL(req.url).searchParams.get('me');
  // somebody whose connection broke comes back under the same id, often before the old one is known to be dead
  for(const old of this.ctx.getWebSockets(me))old.close(4000,'came back');
  const[client,server]=Object.values(new WebSocketPair());
  if(this.ctx.getWebSockets().filter(w=>w.readyState===1).length>=SEATS){server.accept();server.close(4001,'full');return new Response(null,{status:101,webSocket:client})}
  this.ctx.acceptWebSocket(server,[me]);return new Response(null,{status:101,webSocket:client})}
 webSocketMessage(ws,m){
  if(typeof m!=='string'||m.length>BIGGEST)return ws.close(1009,'too big');
  const s=Date.now()/1000|0;let r=this.rate.get(ws);if(!r||r.s!==s)this.rate.set(ws,r={s,n:0});if(++r.n>PER_SECOND)return ws.close(1008,'too many');
  const i=m.indexOf('\n');if(i<0||i>32)return;const text=m.slice(i+1);
  for(const w of i?this.ctx.getWebSockets(m.slice(0,i)):this.ctx.getWebSockets())if(w!==ws&&w.readyState===1)try{w.send(text)}catch(e){}}
 webSocketClose(ws){try{ws.close()}catch(e){}}
 webSocketError(){}}

const FILES='geo.js sim.js link.js ui.js'.split(' '),text=(t,status)=>new Response(t,{status,headers:{'Content-Type':'text/plain;charset=utf-8'}});
const find=(b,t,from=0)=>{const q=new TextEncoder().encode(t);for(let i=b.indexOf(q[0],from);i>=0;i=b.indexOf(q[0],i+1))if(q.every((c,k)=>b[i+k]===c))return i;return-1};

// swap one marker in a file for something else, without reading the whole file as text
const put=(b,mark,l)=>{const i=find(b,mark),n=mark.length;if(i<0)return b;const out=new Uint8Array(b.length-n+l.length);out.set(b.subarray(0,i));out.set(l,i);out.set(b.subarray(i+n),i+l.length);return out};

export default{async fetch(req,env){const url=new URL(req.url),p=url.pathname;
 const src=f=>fetch(`${env.SOURCE}/${env.COMMIT}/${f}`,{cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':31536000,'300-599':0}}});
 const room=/^\/room\/([a-z0-9]{8,32})$/.exec(p);
 if(room){if(req.headers.get('Upgrade')!=='websocket')return text('This is where two phones meet. Open the game instead.',426);
  const from=req.headers.get('Origin');if(from!==url.origin&&!env.ORIGINS.split(' ').includes(from))return text('Not from here',403);
  if(!/^[a-z0-9]{6,16}$/.test(url.searchParams.get('me')||''))return text('Who is it?',400);
  return env.ROOM.getByName(room[1]).fetch(req)}
 if(req.method!=='GET'&&req.method!=='HEAD')return text('No',405);
 if(p==='/robots.txt')return text('User-agent: *\nDisallow: /',200);
 if(p==='/'){const r=await src('src/index.template.html');if(!r.ok)return text('The game could not be fetched. Try again in a minute.',502);
  const tag=f=>`</script><script src="p/${env.COMMIT}/${f}"></script><script>`,html=(await r.text())
   .replace('<title>',()=>'<meta name="robots" content="noindex"><meta name="relay" content="/"><title>')
   .replace('/*SIM*/',()=>FILES.slice(0,3).map(tag).join('')).replace('/*UI*/',()=>tag('ui.js'));
  return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-cache','X-Robots-Tag':'noindex'}})}
 // the same cuts as in build.mjs: sim.js ends where its list of exports begins, and the coastlines and version go into ui.js
 const file=/^\/p\/([0-9a-f]{40})\/([a-z]+\.js)$/.exec(p),send=(body,type)=>new Response(body,{headers:{'Content-Type':type,'Cache-Control':'public,max-age=31536000,immutable','X-Robots-Tag':'noindex'}});
 if(file&&file[1]===env.COMMIT&&FILES.includes(file[2])){const f=file[2],js='application/javascript;charset=utf-8',[r,land]=await Promise.all([src('src/'+f),f==='ui.js'?src('src/land.b64'):null]);
  if(!r.ok||land&&!land.ok)return text('Not to be had just now',502);
  if(f==='geo.js'||f==='link.js')return send(r.body,js);
  const b=new Uint8Array(await r.arrayBuffer());
  if(f==='sim.js')return send(b.subarray(0,find(b,'const API=',Math.max(0,b.length-16384))),js);
  return send(put(put(b,'@LAND@',new Uint8Array(await land.arrayBuffer())),'@VERSION@',new TextEncoder().encode(env.COMMIT.slice(0,7))),js)}
 const v=/^\/voices\/([a-z]+)\.(json|mp3)$/.exec(p);
 if(v){const r=await src('voices/'+v[1]+'.'+v[2]);return r.ok?send(r.body,v[2]==='mp3'?'audio/mpeg':'application/json'):text('No such voice',404)}
 return text('Nothing here',404)}};
