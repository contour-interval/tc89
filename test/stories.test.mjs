// Every phrase that WIKI links must stand in its story, or a link is lost without a word when a story is rewritten.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const ui=readFileSync(new URL('../src/ui.js',import.meta.url),'utf8'),from=ui.indexOf('const NATO_TEXT='),to=ui.indexOf('// one line when it is over');
const {NATO_TEXT,WIKI,linked}=new Function(ui.slice(from,to)+';return{NATO_TEXT,WIKI,linked}')();
for(const n of Object.keys(NATO_TEXT))test(n+': the links in the story',()=>{const s=NATO_TEXT[n].story,out=linked(n);
 assert.ok(WIKI[n]?.length,'the story has links');for(const[w]of WIKI[n])assert.ok(s.includes(w.replace(/[[\]]/g,'')),'not in the story: '+w);
 assert.equal((out.match(/<a /g)||[]).length,WIKI[n].length,'no two links overlap');assert.equal(out.replace(/<a [^>]*>|<\/a>/g,''),s,'the words are unchanged');
 assert.equal(new Set(WIKI[n].map(w=>w[1])).size,WIKI[n].length,'an article is linked once')});
