// a phone can throw away everything in graphics memory (it did, in Berlin). Take it away on purpose, bring it back, and compare the two pictures
import {chromium,webkit} from 'playwright';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url),three=readFileSync(req.resolve('three/build/three.min.js'),'utf8'),url=new URL('../dist/index.html',import.meta.url).href,safari=process.argv.includes('--webkit');
const b=safari?await webkit.launch():await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
for(const id of['s_fr','s_us','s_sg']){const p=await b.newPage({viewport:{width:844,height:390}});await p.addInitScript(()=>{window.CV=[];const o=document.createElement.bind(document);document.createElement=(t,...a)=>{const e=o(t,...a);if(t==='canvas')CV.push(e);return e}});
 await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'application/javascript'}));await p.goto(url);await p.waitForTimeout(900);
 await p.evaluate(id=>{document.getElementById(id).click();document.querySelector('#bWatch').click();document.querySelectorAll('#lv button')[1].click();for(let i=0;i<200;i++)__t.tick(.05)},id);
 const mean=()=>p.evaluate(()=>{__t.render();const gl=__t.ren.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/w/h/3});
 await p.waitForTimeout(800);const before=await mean();
 await p.evaluate(()=>{const gl=__t.ren.getContext(),x=gl.getExtension('WEBGL_lose_context');x.loseContext();for(const c of CV.concat([...document.querySelectorAll('canvas')]))if(c!==gl.canvas&&c.width)try{const q=c.getContext('2d');q.save();q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,c.width,c.height);q.restore()}catch(e){}setTimeout(()=>x.restoreContext(),300)});
 await p.waitForTimeout(3500);const after=await mean(),ok=Math.abs(after-before)<before*.12;if(!ok)bad++;console.log(id,'brightness',before.toFixed(1),'then',after.toFixed(1),ok?'ok':'LOST SOMETHING');await p.close()}
await b.close();process.exit(bad?1:0);
