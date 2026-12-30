// ---------- two windows, one battle ----------
// One window (the host) runs the battle. The other only draws it. Nothing here knows any rules: it walks whatever hangs off one
// object, tells the other side what has changed since last time, and keeps every thing the same thing over there, so that a tank
// is still the same tank and can be drawn, tapped and pointed at.
// The battle itself is root.g. Fields that belong to one window's drawing are left alone, and so is everything the other window can work out for itself
const ROOT=new Set('R L N events seats mom scoped long under face legA legB legR legOf pa pb'.split(' ')),KEEP=new Set('vis du tk tkAt lx lz rx rz leg at0 vh atMe burn pt sn lit dk gau'.split(' '));
const tight=v=>Number.isFinite(v)?Math.abs(v)<10?Math.round(v*1e5)/1e5:Math.round(v*100)/100:[v!==v?'n':v>0?'+':'-'];
function sender(){const ids=new WeakMap(),had=new Map(),at=new Map();let next=1;
 const idOf=o=>{let i=ids.get(o);if(!i)ids.set(o,i=next++);return i};
 return{of:i=>at.get(i),diff(root){const top=root.g,out=[],seen=new Set(),Q=[root];seen.add(idOf(root));
  const enc=v=>{const t=typeof v;if(t==='number')return tight(v);if(t==='string'||t==='boolean'||v===null)return v;if(t!=='object')return['u'];const i=idOf(v);if(!seen.has(i)){seen.add(i);Q.push(v)}return[i]};
  for(let q=0;q<Q.length;q++){const o=Q[q],i=idOf(o),old=had.get(i);at.set(i,o);
   if(Array.isArray(o)||o instanceof Set||o instanceof Map){const k=Array.isArray(o)?1:o instanceof Set?2:3,L=k===3?[...o].map(([a,b])=>[enc(a),enc(b)]):Array.from(o,enc),s=JSON.stringify(L);if(s!==old){had.set(i,s);out.push([i,k,L])}continue}
   const was=old||Object.create(null),ch={},gone=[];let n=0;for(const k of Object.keys(o)){if(KEEP.has(k)||o===top&&ROOT.has(k)||typeof o[k]==='function')continue;const e=enc(o[k]),s=typeof e==='object'&&e?'@'+e[0]:e;if(was[k]!==s||!(k in was)){was[k]=s;ch[k]=e;n++}}
   for(const k in was)if(!(k in o)){delete was[k];gone.push(k)}if(!old)had.set(i,was);if(n||gone.length||!old)out.push(gone.length?[i,0,ch,gone]:[i,0,ch])}
  const drop=[];for(const i of had.keys())if(!seen.has(i)){had.delete(i);at.delete(i);drop.push(i)}return{r:idOf(root),c:out,d:drop}}}}
// what glides from one report to the next instead of jumping, and how far it may go before it is a jump after all
const GLIDE={x:40,z:40,alt:60,h:3,pitch:9,t:.6,yaw:9,hdg:9,hd:9,tyaw:9},TURNS=new Set(['yaw','hdg','hd','tyaw']);
function receiver(){const at=new Map(),ids=new WeakMap(),go=new Map();let last=0,gap=.066;
 return{of:i=>at.get(i),idOf:o=>ids.get(o),apply(m,now){if(last)gap+=(Math.min(.25,Math.max(.03,(now-last)/1000))-gap)*.2;last=now;
  for(const[i,k]of m.c)if(!at.has(i)){const o=k===1?[]:k===2?new Set():k===3?new Map():{};at.set(i,o);ids.set(o,i);o===0||go.set(o,null)}
  const dec=e=>!Array.isArray(e)?e:typeof e[0]==='number'?at.get(e[0]):e[0]==='u'?undefined:e[0]==='n'?NaN:e[0]==='+'?Infinity:-Infinity;
  for(const[i,k,v,gone]of m.c){const o=at.get(i),fresh=go.get(o)===null&&go.has(o);if(k===1){o.length=0;for(const e of v)o.push(dec(e))}else if(k===2){o.clear();for(const e of v)o.add(dec(e))}else if(k===3){o.clear();for(const[a,b]of v)o.set(dec(a),dec(b))}
   else{let g=go.get(o);for(const f in v){const n=dec(v[f]);if(!fresh&&typeof n==='number'&&typeof o[f]==='number'&&f in GLIDE){const d=TURNS.has(f)?wrap(n-o[f]):n-o[f];if(Math.abs(d)<GLIDE[f]){if(!g)go.set(o,g={});g[f]={a:o[f],d,b:n,t:now};continue}}o[f]=n;if(g)delete g[f]}if(gone)for(const f of gone)delete o[f]}}
  for(const[o,g]of go)if(g===null)go.delete(o);for(const i of m.d){const o=at.get(i);go.delete(o);at.delete(i)}return at.get(m.r)},
  // move everything that is on its way
  glide(now){for(const[o,g]of go){let n=0;for(const f in g){const q=g[f],k=Math.min(1,(now-q.t)/1000/gap);if(k>=1){o[f]=q.b;delete g[f]}else{o[f]=TURNS.has(f)?wrap(q.a+q.d*k):q.a+q.d*k;n++}}if(!n)go.delete(o)}},
  settle(o,f){const g=go.get(o);if(g)delete g[f]}}}
// how the two windows talk. Both ways have the same calls: say something, ask if the line is busy, and hang up.
// On one computer it is a channel between tabs
function tabs(room,me,hear){const c=new BroadcastChannel('tc89-'+room);c.onmessage=e=>{const m=e.data;if(m&&m.from!==me&&(!m.to||m.to===me))hear(m)};return{say(m){m.from=me;c.postMessage(m)},busy:()=>false,close(){c.close()}}}
// Between two phones it is the relay (relay/worker.js). A phone loses its connection all the time, so this one keeps coming back,
// and says so: up(true) when there is a line, up(false) when there is none
function relay(at,room,me,hear,up){let ws=null,wait=500,again=0,gone=false,asked=0;const where=new URL('room/'+room+'?me='+me,at);where.protocol=where.protocol.replace('http','ws');
 // what comes from outside never gets to be a tag in the page or the inside of an object
 const read=t=>JSON.parse(t,(k,v)=>k==='__proto__'?undefined:typeof v==='string'?v.replace(/</g,'‹'):v);
 const drop=()=>{const w=ws;ws=null;if(w){w.onopen=w.onclose=w.onmessage=w.onerror=null;try{w.close()}catch(e){}up(false)}},later=()=>{drop();clearTimeout(again);if(!gone){again=setTimeout(call,wait*(.7+Math.random()*.6));wait=Math.min(6000,wait*2)}};
 const call=()=>{clearTimeout(again);if(gone)return;drop();const w=ws=new WebSocket(where);asked=performance.now();w.onopen=()=>{wait=500;asked=0;up(true)};w.onclose=e=>{if(e.code===4001)wait=6000;later()};
  w.onmessage=e=>{asked=0;if(e.data==='pong')return;let m;try{m=read(e.data)}catch(x){return}if(m&&typeof m==='object')try{hear(m)}catch(x){console.error(x)}}};
 // a line can be dead without anybody saying so
 const ask=()=>{if(ws&&ws.readyState===1&&!asked){asked=performance.now();ws.send('ping')}},look=()=>{if(asked&&performance.now()-asked>7000){asked=0;later()}},back=()=>{if(document.hidden||gone)return;if(!ws){wait=500;return call()}ask();const q=asked;if(q&&ws.readyState===1)setTimeout(()=>{if(asked===q&&!gone){wait=500;later()}},2500)};
 let n=0;const t=setInterval(()=>{look();if(++n%10===0)ask()},1000);addEventListener('online',back);document.addEventListener('visibilitychange',back);call();
 return{say(m){if(ws&&ws.readyState===1){const to=m.to||'';m.from=me;ws.send(to+'\n'+JSON.stringify(m))}},busy:()=>!ws||ws.readyState!==1||ws.bufferedAmount>24000,close(){gone=true;clearInterval(t);clearTimeout(again);removeEventListener('online',back);document.removeEventListener('visibilitychange',back);const w=ws;ws=null;if(w){w.onopen=w.onclose=w.onmessage=null;w.close()}}}}
