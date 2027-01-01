// opens the built game in Chrome, starts all forty sides, fights one battle to its ending and fails on any page error
import {chromium} from 'playwright';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url),three=readFileSync(req.resolve('three/build/three.min.js'),'utf8'),url=new URL('../dist/index.html',import.meta.url).href;
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}),errors=[];
for(const size of[{width:390,height:844},{width:844,height:390}]){const p=await b.newPage({viewport:size,hasTouch:true});await p.addInitScript(()=>{try{localStorage.setItem('tc89-tilt','off')}catch(e){}}); // the question at the first battle is test/tilt.mjs's business
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/three.min.js',r=>r.fulfill({body:three,contentType:'application/javascript'}));await p.goto(url);await p.waitForTimeout(800);
 const ids=await p.evaluate(()=>[...document.querySelectorAll('[id^=s_]')].map(x=>x.id));if(ids.length!==40)errors.push('expected 40 sides, found '+ids.length);
 for(const id of ids){await p.evaluate(id=>{document.getElementById('menu').classList.remove('hide');document.getElementById(id).click();document.querySelectorAll('#lv button')[2].click();document.querySelector('#bWatch').click();for(let i=0;i<200;i++)__t.tick(.05)},id);await p.waitForTimeout(120)}
 const end=await p.evaluate(()=>{for(let i=0;i<30000&&!__t.G.over;i++)__t.tick(.05);return __t.G.over&&__t.G.over.why});if(!end)errors.push('the last battle never ended');console.log(size.width+'x'+size.height,'ok, ended:',end);await p.close()}
await b.close();if(errors.length){console.error(errors);process.exit(1)}
