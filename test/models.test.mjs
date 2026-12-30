// Every vehicle and aircraft that any side brings must still have a drawing of its own.
// Without one it silently turns into the default tank, which once happened to all the jets.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const ui=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8'),sim=readFileSync(new URL('../src/sim.js',import.meta.url),'utf8');
const drawn=new Set([...ui.matchAll(/type==='([A-Z0-9_a-z-]+)'/g)].map(m=>m[1]));
test('jets have their own drawing',()=>{assert.ok(ui.includes("else if(type.slice(0,2)==='J_'||"))});
const want=new Set(['HIND','COBRA','LIGHT','MI8','SEAK','LCAC','LCACR','LEBED','LEBEDR','GEPARD','ZSU','M163','GRAD','HOW','GVOZ','M109','TRUK']);
for(const m of sim.matchAll(/BMP:'([A-Z0-9]+)'/g))want.add(m[1]);
for(const m of ui.match(/const TAXI=\{[^}]*\}/)[0].matchAll(/:'([A-Z0-9]+)'/g))want.add(m[1]);

// helicopters and aircraft are lofted from a table of rings instead
const ringed=k=>new RegExp("(^|[ ,{'])"+k+"'?:\\{[^{}]{0,60}S:\\[",'m').test(ui);
for(const k of want){if(k==='BMP1')continue;test('drawing for '+k,()=>assert.ok([k,k+'F',k.replace(/E$/,'')].some(q=>drawn.has(q))||ringed(k),k+' has no drawing'))}
