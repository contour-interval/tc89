// how much of the shipped ground does a generated file reproduce?
//   node tools/maps/compare.mjs tools/maps/work/geo.js [more files, a later one wins]
import {readFileSync} from 'node:fs';
const maps=f=>{const l=readFileSync(f,'utf8').split('\n')[0];return JSON.parse(l[0]==='{'?l:l.slice(l.indexOf('=')+1).replace(/;\s*$/,''))};
const a=Object.assign({},...process.argv.slice(2).map(maps)),b=maps(new URL('../../src/geo.js',import.meta.url));if(!a||!b)throw Error('no maps found in the file');
const name={h:'heights',w:'woods',ridges:'lines',places:'names',gal:'cliffs',base:'base height'};
for(const k in b){if(!a[k])continue;const d=Object.keys(b[k]).filter(p=>JSON.stringify(a[k][p])!==JSON.stringify(b[k][p]));
  console.log(k.padEnd(8),d.length?'differs in '+d.map(p=>name[p]||p).join(', '):'identical')}
console.log('not in the file:',Object.keys(b).filter(k=>!a[k]).join(' ')||'none');
