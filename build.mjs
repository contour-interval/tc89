// src/ -> dist/index.html (the whole game in one file) and dist/sim.cjs (the battle without any drawing, for tests and tuning)
import {readFileSync as r, writeFileSync as w, mkdirSync} from 'node:fs';import {execSync} from 'node:child_process';
const src=f=>r(new URL('src/'+f,import.meta.url),'utf8'),geo=src('geo.js'),sim=src('sim.js'),link=src('link.js'),ui=src('ui.js'),land=src('land.b64');
// the three files share one scope, so the same top-level name in two of them is a bug
const names=t=>new Set([...t.split('const API=')[0].matchAll(/^(?:function|const|let) +([\w$]+)/gm)].map(m=>m[1]));
for(const[a,x,b,y]of[['sim',sim,'ui',ui],['geo',geo,'ui',ui],['geo',geo,'sim',sim],['geo',geo,'link',link],['sim',sim,'link',link],['link',link,'ui',ui]]){const X=names(x),clash=[...names(y)].filter(n=>X.has(n));if(clash.length)throw new Error(`${a}.js and ${b}.js both define ${clash.join(', ')}`)}
let version=JSON.parse(r(new URL('package.json',import.meta.url),'utf8')).version;try{version+=' '+execSync('git rev-parse --short HEAD',{cwd:new URL('.',import.meta.url),stdio:['ignore','pipe','ignore']}).toString().trim()}catch(e){} // so a report says which build it came from
const put=(t,k,v)=>t.split(k).join(v);
mkdirSync(new URL('dist/',import.meta.url),{recursive:true});
w(new URL('dist/index.html',import.meta.url),put(put(src('index.template.html'),'/*SIM*/',geo+sim.split('const API=')[0]+link),'/*UI*/',put(put(ui,'@LAND@',land),'@VERSION@',version)));
// the studies need a few rules that the game itself keeps to itself
w(new URL('dist/sim.cjs',import.meta.url),geo+link+sim.replace("if(typeof module!=='undefined')module.exports=API;","Object.assign(API,{part,way,ROUND,sender,receiver});if(typeof module!=='undefined')module.exports=API;"));console.log('built dist/index.html and dist/sim.cjs');
import{cpSync}from'node:fs';cpSync(new URL('./voices',import.meta.url),new URL('./dist/voices',import.meta.url),{recursive:true});
