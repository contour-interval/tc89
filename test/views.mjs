// looks through every glass on a phone-sized page: the aim stays put from one to the next, a tap in the gun sight takes the vehicle under it, and watching works
import {chromium} from 'playwright';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url),three=readFileSync(req.resolve('three/build/three.min.js'),'utf8'),url=process.env.PAGE||new URL('../dist/index.html',import.meta.url).href,shots=process.env.SHOTS;
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}),bad=[];
const check=(ok,t)=>{console.log(ok?'ok  ':'FAIL',t);if(!ok)bad.push(t)};
await Promise.all([{width:390,height:844},{width:844,height:390}].map(async size=>{const p=await b.newPage({viewport:size,hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1}),name=size.width+'x'+size.height;await p.addInitScript(()=>{try{localStorage.setItem('tc89-tilt','off')}catch(e){}}); // the question at the first battle is test/tilt.mjs's business
 p.on('pageerror',e=>bad.push(e.message));await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'application/javascript'}));
 await p.goto(url);await p.waitForTimeout(800);const shot=async n=>{if(shots){await p.evaluate(()=>{__t.U.uiNow=true});await p.waitForTimeout(400);await p.screenshot({path:shots+'/'+name+'-'+n+'.png'})}};
 const begin=(seat,lv)=>p.evaluate(([seat,lv])=>{document.getElementById('menu').classList.remove('hide');document.getElementById('s_us').click();document.querySelectorAll('#lv button')[lv].click();document.querySelector(seat).click();window.run=s=>{for(let i=0;i<s*20&&!__t.G.over;i++)__t.tick(.05);__t.U.uiNow=true;__t.render()};
  window.press=k=>{const b=document.querySelector(k);b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))};window.aim=()=>{__t.render();const d=new __t.THREE.Vector3();const c=CAM();c.getWorldDirection(d);return[Math.atan2(-d.x,-d.z)*57.3,Math.asin(d.y)*57.3]};
  if(!window.CAM){const R=__t.ren.render.bind(__t.ren);let last;__t.ren.render=(s,c)=>{if(c.far===7000)last=c;R(s,c)};window.CAM=()=>last}
  },[seat,lv]);
 // ---- the aim, in play
 await begin('#bPlay',1);
 const aims=await p.evaluate(()=>{run(1);const V=k=>{press('#eyesr [data-k='+k+']');return aim()},o={};__t.G.gs={e:null,phase:'idle',t:0,blind:0};V('up');__t.U.cyaw+=.22;__t.U.cpitch=.012;const quiet=()=>{for(const e of __t.G.en){e.x=0;e.z=-9000}__t.G.arty=[];__t.G.prep=0;__t.G.alert=null};quiet();__t.G.h=__t.G.hWant=1;o.over=!!__t.G.over;o.up=aim();o.binos=V('binos');o.half=V('half');o.shut=V('shut');o.binos2=V('binos');o.gun=V('gun');for(let i=0;i<120;i++){quiet();__t.tick(.05)}o.over2=!!__t.G.over;o.gunLater=aim();o.gunYaw=[__t.G.yaw*57.3,__t.G.pitch*57.3];o.back=V('half');o.out=V('out');o.in=V('binos');return o});
 console.log(name,JSON.stringify(aims,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
 for(const k of['binos','half','shut','binos2','gun','back'])check(Math.abs(aims[k][0]-aims.up[0])<.7&&Math.abs(aims[k][1]-aims.up[1])<.7,name+' aim stays put: '+k);
 check(Math.abs(aims.gunLater[0]-aims.up[0])<1.5,name+' the gun comes round to it');check(Math.abs(aims.in[0]-aims.out[0])<.7,name+' outside to binos keeps the bearing');
 // ---- taps in the gun sight. A finger lands anywhere on the hull and trembles a little
 const taps=await p.evaluate(()=>{const G=__t.G,U=__t.U,hud=document.getElementById('hud'),W=innerWidth,H=innerHeight;let n=0,hit=0;const miss=[];
  // a narrow sight shows few vehicles at a time, so fight as many battles as it takes
  for(let battle=0;battle<12&&n<16;battle++){document.querySelectorAll('#menu')[0].classList.remove('hide');document.querySelectorAll('#lv button')[1].click();document.querySelector('#bPlay').click();const g=__t.G;
  for(let i=0;i<20*200&&n<16&&!g.over;i++){g.hurt.tc=g.hurt.gunner=false;g.gun=g.mob=true;g.hWant=1;__t.tick(.05);if(i%30)continue;if(__t.U.view!=='gun')press('#eyesr [data-k=gun]');__t.render();const c=CAM(),v=new __t.THREE.Vector3(),F=H/2/Math.tan(c.fov*Math.PI/360);
   for(const e of g.en){if(e.dead||e===g.gs.e||!e.x)continue;v.set(e.x,__t.H(e.x,e.z)+1.5,e.z);const m=F/v.distanceTo(c.position);v.project(c);const x=(v.x+1)/2*W,y=(1-v.y)/2*H;if(v.z>=1||x<20||x>W-20||y<H*.12||y>H*.66||e.duck>0)continue;if(!__t.los(g,e))continue;
    // two that overlap in the sight: either would be a fair answer
    if(g.en.some(o=>{if(o===e||o.dead)return false;v.set(o.x,__t.H(o.x,o.z)+1.5,o.z).project(c);return v.z<1&&Math.hypot((v.x+1)/2*W-x,(1-v.y)/2*H-y)<8*m+30}))continue;
    const s=n%2?1:-1,tx=x+s*2.4*m*((n%5)/5),ty=y+4,id=1;
    // an arrow at the edge of the screen, pointing at some other enemy, takes a tap that lands on it
    if((__t.U.thr||[]).some(q=>Math.hypot(q.x-tx,q.y-ty)<40))continue;n++;const ev=(t,x,y)=>hud.dispatchEvent(new PointerEvent(t,{pointerId:id,isPrimary:true,clientX:x,clientY:y,bubbles:true}));ev('pointerdown',tx,ty);for(let k=0;k<4;k++)ev('pointermove',tx+(k%2?2:-1),ty+(k%2?-1:2));ev('pointerup',tx,ty);
    if(g.gs.e===e||g.gs.e&&Math.hypot(g.gs.e.x-e.x,g.gs.e.z-e.z)<25)hit++;else miss.push([e.type,Math.round(tx),Math.round(ty),g.gs.e?g.gs.e.type+' at '+Math.round(Math.hypot(g.gs.e.x-e.x,g.gs.e.z-e.z))+'m instead':'none']);break}}}
  return{n,hit,miss}}).catch(e=>({err:e.message}));
 console.log(name,'taps',JSON.stringify(taps));check(taps.n>=8&&taps.hit/taps.n>=.9,name+' a tap in the gun sight takes the vehicle: '+taps.hit+' of '+taps.n);
 // ---- watching: outside, following the computer, and looking for yourself
 // some battles are over before the checks are done, so fight until one lasts
 let watch;for(let t=0;t<6&&(!watch||watch.over);t++){await begin('#bWatch',1);
 watch=await p.evaluate(()=>{const o={},U=__t.U,G=__t.G,on=()=>[...document.querySelectorAll('#eyesr .on')].map(b=>b.dataset.k).join(),hud=document.getElementById('hud');run(20);o.start=[on(),U.fly];press('#eyesr [data-k=crew]');o.follow=on();o.same=0;o.n=0;const seen=new Set();
  for(let i=0;i<500&&(i<120||seen.size<2)&&!G.over;i++){run(.5);if(U.crewN)continue;o.n++;const now=U.view==='gun'?'gun':U.look;seen.add(now);if(now===U.crew)o.same++}o.seen=[...seen];
  const yaw=G.yaw,ev=(t,x,y)=>hud.dispatchEvent(new PointerEvent(t,{pointerId:1,isPrimary:true,clientX:x,clientY:y,bubbles:true}));ev('pointerdown',200,200);for(let k=1;k<9;k++)ev('pointermove',200+k*8,200);ev('pointerup',264,200);o.turned=Math.abs(G.yaw-yaw);o.free=U.wv;const mine=U.cyaw,h0=G.hatch;run(3);o.stays=Math.abs(U.cyaw-mine);o.hatch=U.hs===+G.hatch;
  const other=['shut','half','up'].find((k,i)=>i!==U.hs);press('#eyesr [data-k='+other+']');o.locked=G.hatch===U.hs&&U.wv==='free';const e=G.gs.e,c=G.cleared,m=G.move;press('#bFire');press('#bDown');press('#bL');press('#bPop');o.hands=G.gs.e===e&&G.cleared===c&&G.move===m;press('#eyesr [data-k=crew]');o.again=U.wv;
  const a=aim();o.over=!!G.over;press('#bDes');o.took=!__t.BOT;const q=aim();o.keep=Math.hypot(a[0]-q[0],a[1]-q[1]);return o});}
 console.log(name,'watch',JSON.stringify(watch));
 check(watch.start[0]==='out'&&watch.start[1],name+' watching starts outside');check(watch.n>30&&watch.same===watch.n&&watch.seen.length>=2,name+' Follow shows the glass the computer uses');
 check(watch.free==='free'&&watch.stays<.001&&watch.hatch,name+' a drag gives a free look, hatch as the computer has it');check(watch.turned===0&&watch.locked&&watch.hands,name+' a watcher cannot touch the tank');check(watch.again==='crew'&&watch.took&&watch.keep<.7,name+' Follow again, then take over with the same view');
 if(shots){await begin('#bWatch',1);await p.evaluate(()=>run(25));await shot('watch-outside');await p.evaluate(()=>press('#eyesr [data-k=crew]'));for(const n of[1,2,3]){await p.evaluate(()=>run(9));await shot('follow'+n)}await p.evaluate(()=>press('#eyesr [data-k=binos]'));await p.evaluate(()=>run(.2));await shot('free');
  await begin('#bPlay',1);await p.evaluate(()=>{run(12);press('#eyesr [data-k=half]')});await shot('play-eyes');await p.evaluate(()=>press('#eyesr [data-k=binos]'));await shot('play-binos');await p.evaluate(()=>press('#eyesr [data-k=gun]'));await shot('play-gun')}
 await p.close()}));
await b.close();if(bad.length){console.error(bad);process.exit(1)}
