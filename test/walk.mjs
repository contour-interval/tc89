// walks through the screens by pressing whatever is there, thousands of times, and looks for a place with no way out.
// After every press: no error, something on the screen can be pressed, the menu agrees with the battle behind it, and a battle that is over shows its result.
// Every state seen is written down as a short name, and from each new one the walk also takes the shortest way back to the menu and returns to a battle.
// SEEDS=1,2,3 STEPS=300 SIDES=us,ca choose what to walk
import {chromium} from 'playwright';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url),three=readFileSync(req.resolve('three/build/three.min.js'),'utf8'),url=new URL('../dist/index.html',import.meta.url).href;
const steps=+(process.env.STEPS||300),seeds=(process.env.SEEDS||'1,2,3,4').split(',').map(Number),sides=(process.env.SIDES||'us,ca,mc,no,su,er,sj,se').split(',');
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[],all=new Set(),edges=new Set();
// runs in the page
const setup=([seed,sides])=>{const $=i=>document.getElementById(i),T=__t;let s=seed*7919%2147483647;const R=()=>(s=s*48271%2147483647)/2147483647,pick=a=>a[R()*a.length|0];
 // the page's own clock is stopped, so that a walk with the same seed takes the same way
 window.requestAnimationFrame=()=>0;const late=[];window.setTimeout=(f,t)=>{late.push([f,t||0]);return late.length};window.open=()=>null;
 const shut=i=>$(i).classList.contains('hide'),lay=()=>!shut('ask')?'ask':!shut('how')?'how':!shut('menu')?'menu':T.U.study?'study':!shut('mapov')?'map':'battle';
 const seen=e=>{const r=e.getBoundingClientRect();if(!r.width||e.disabled)return false;const c=getComputedStyle(e);if(c.visibility==='hidden'||c.pointerEvents==='none')return false;e.scrollIntoView({block:'nearest'});const q=e.getBoundingClientRect(),o=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return!!o&&(o===e||e.contains(o))};
 const root={ask:'#ask',how:'#how',menu:'#menu',study:'body',map:'#mapov',battle:'body'};
 const name=e=>e.id||e.dataset.k||e.dataset.i||e.key||e.textContent.slice(0,12);
 const things=()=>[...document.querySelectorAll(root[lay()]+' button,'+root[lay()]+' summary'+(lay()==='battle'?',#mini':''))].filter(seen);
 const press=e=>{const r=e.getBoundingClientRect(),o={pointerId:3,isPrimary:true,pointerType:'touch',clientX:r.left+r.width/2,clientY:r.top+r.height/2,bubbles:true,cancelable:true};e.dispatchEvent(new PointerEvent('pointerdown',o));e.dispatchEvent(new PointerEvent('pointerup',o));e.click()};
 const run=(n,dt=.05)=>{for(let i=0;i<n;i++)T.tick(dt);while(late.length){const l=late.splice(0);for(const[f]of l)f()}T.U.uiNow=true;T.render()};
 const state=()=>{const G=T.G,U=T.U,l=lay(),live=G&&!G.over&&!U.study;return[l,G&&!U.study?['range','easy','hard'][G.level]:'-',live?T.BOT?'watch':'play':G&&G.over?'over':'none',...(live?[U.fly?'out':U.view==='gun'?'gun':U.look,G.les&&'lesson',G.aboard&&'aboard',!G.mob&&'track',!G.gun&&'gunout',G.hurt.tc&&'tc',G.hurt.gunner&&'gunner',G.move&&'moving']:[])].filter(Boolean).join(' ')};
 const tap=(x,y,x2=x,y2=y,on='hud')=>{const e=$(on),v=(t,x,y)=>e.dispatchEvent(new PointerEvent(t,{pointerId:4,isPrimary:true,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));v('pointerdown',x,y);if(x2!==x)for(let i=1;i<5;i++)v('pointermove',x+(x2-x)*i/4,y+(y2-y)*i/4);v('pointerup',x2,y2)};
 const check=()=>{const G=T.G,l=lay(),live=!!G&&!G.over&&!T.U.study,out=[],can=things();if(!can.length)out.push('nothing can be pressed');
  if(l==='menu'){if(live===shut('bRes'))out.push(live?'a battle is waiting but there is no Resume':'Resume with nothing to go back to');for(const i of['bPlay','bWatch','bHow','bSnd'])if(!can.includes($(i)))out.push(i+' cannot be pressed in the menu')}
  if(l==='battle'){if(!live)out.push('a finished battle is still on the screen');if(!can.includes($('bMenu')))out.push('no Menu button')}
  if(l==='ask'&&!(can.includes($('askTilt'))&&can.includes($('askDrag'))))out.push('the question about tilting cannot be answered');if(l==='map'&&!can.includes($('bClose')))out.push('the map cannot be closed');if(l==='how'&&!can.includes($('bHowX')))out.push('How to play cannot be closed');return out};
 // the way back to the menu from anywhere, and then back into the battle
 const home=()=>{const G=T.G,was=!!G&&!G.over&&!T.U.study;for(let i=0;i<4&&lay()!=='menu';i++){const l=lay();if(l==='study')press($('walk').lastChild);else press($({ask:'askDrag',how:'bHowX',map:'bClose',battle:'bMenu'}[l]));run(1)}if(lay()!=='menu')return['no way back to the menu'];const o=check();if(was&&T.G===G&&!G.over){press($('bRes'));run(1);if(lay()!=='battle'&&!G.over)o.push('Resume does not resume')}return o};
 const hurt={track:G=>{G.mob=false;G.move=null},gun:G=>{G.gun=false},tc:G=>{G.hurt.tc=true},gunner:G=>{G.hurt.gunner=true},loader:G=>{G.hurt.loader=true},dead:G=>{G.over=null;for(const e of G.en)e.dead=true},alone:G=>{for(const w of G.plt)w.dead=true}};
 window.walk={state,check,home,go(){const l=lay(),G=T.G,q=R();let did;
  if(l==='map'&&q<.35){const r=$('big').getBoundingClientRect(),x=r.left+R()*r.width,y=r.top+R()*r.height;tap(x,y,x,y,'big');did='tap the map'}
  else if((l==='battle'||l==='study')&&q<.3){const x=20+R()*(innerWidth-40),y=60+R()*innerHeight*.6;if(R()<.5){tap(x,y);did='tap'}else{tap(x,y,x+R()*120-60,y+R()*60-30);did='drag'}}
  else if(l==='battle'&&q<.36){const k=pick(Object.keys(hurt));if(!G.aboard&&!G.les&&!G.over){hurt[k](G);did='force '+k}else did='wait'}
  else if(l==='battle'&&q<.42){did='wait long';run(400,.05)}
  else if(l==='menu'&&q<.12){const e=$('s_'+pick(sides));if(e){e.click();did='side '+e.id}else did='wait'}
  else{const a=things().filter(e=>e.id!=='bug'&&(e.id!=='bMenu'||R()<.3));if(!a.length)return'nothing';const e=pick(a);did=name(e);press(e)}
  run(1+(R()*30|0));return did}}};
const walkOne=async(seed,[width,height])=>{const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true}),errs=[];p.on('pageerror',e=>errs.push(e.message+' '+String(e.stack).split('\n')[1]));await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'application/javascript'}));await p.goto(url);await p.waitForTimeout(500);await p.evaluate(setup,[seed,sides]);
 let was=await p.evaluate(()=>walk.state()),trail=[];const mine=new Set();
 for(let i=0;i<steps;i++){const r=await p.evaluate(known=>{let did,er=[];try{did=walk.go()}catch(e){er.push(e.message+' '+String(e.stack).split('\n')[1])}const s=walk.state();er.push(...walk.check());if(!er.length&&!known.includes(s))er.push(...walk.home());return[did,s,er]},[...mine]);
  const[did,s,er]=r;mine.add(s);all.add(s);edges.add(was+' > '+did+' > '+s);trail.push(did+' > '+s);was=s;er.push(...errs.splice(0));
  if(er.length){bad.push('walk '+seed+' '+width+'x'+height+' step '+i+': '+er.join('; ')+'\n    '+trail.slice(-6).join('\n    '));if(bad.length>12)break;await p.reload();await p.waitForTimeout(500);await p.evaluate(setup,[seed*100+i,sides]);was='reload'}}
 await p.close()};
await Promise.all(seeds.map((s,i)=>walkOne(s,i%2?[844,390]:[390,844])));await b.close();
console.log(all.size+' states and '+edges.size+' ways between them in '+seeds.length*steps+' presses');if(process.env.LIST)console.log([...all].sort().join('\n'));
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
