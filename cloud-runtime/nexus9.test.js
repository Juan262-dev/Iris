import assert from 'node:assert/strict';
import sharp from 'sharp';
import {nexusFeature,nexusTick,nexusBest,victor,removeNexus,nexusNames} from './nexus9.js';
import {parseExtra} from './features.js';
import {gameCommands} from './gameHub.js';
const ids=Array.from({length:17},(_,i)=>i.toString(16).padStart(64,'0'));
const [a,b,c]=ids,state={players:Object.fromEntries(ids.map(id=>[id,{xp:0,coins:0}])),custom:{},game7:{theme:'oceano',matches:{old:{keep:true}}}};
let now=1000000;const go=(name,arg,id=a,owner=false)=>nexusFeature({state,id,name,arg,now,owner});
for(const name of nexusNames){assert.equal(parseExtra(':'+name,true).name,name);assert.ok(gameCommands.has(name));}
assert.equal(victor([1,1,1,0,2,0,2,0,0],'velha'),1);
assert.equal(nexusBest([1,1,0,0,2,0,0,0,0],'velha'),2);
const cb=Array(42).fill(0);cb[35]=cb[36]=cb[37]=2;assert.equal(nexusBest(cb,'conecta4'),3);
assert.equal((await go('sala9','novo velha 0')).changed,true);
const d=state.nexus9,r=Object.values(d.rooms)[0],k=r.key;
assert.equal((await go('sala9','entrar '+k,b)).changed,true);
assert.equal((await go('sala9','jogar '+k+' 1',c)).changed,false);
assert.equal((await go('sala9','jogar '+k+' 1',b)).changed,false);
assert.equal((await sharp((await go('sala9','ver '+k,c)).text.image).metadata()).width,720);
for(const [id,m] of [[a,1],[b,4],[a,2],[b,5],[a,3]])assert.ok((await go('sala9','jogar '+k+' '+m,id)).changed);
assert.equal(r.winner,1);assert.equal(d.replays.length,1);assert.equal(d.replays[0].moves.length,5);
assert.ok(!JSON.stringify(d.replays).includes(a));assert.ok((await go('replay9',k+' 2',c)).text.image);
assert.equal((await go('fila9','velha')).changed,true);
assert.equal((await go('fila9','velha',b)).changed,true);
const ranked=Object.values(d.rooms).find(r=>r.ranked&&!r.done);
for(const [id,m] of [[a,1],[b,4],[a,2],[b,5],[a,3]])await go('sala9','jogar '+ranked.key+' '+m,id);
assert.equal(d.ratings[a].score,1012);assert.equal(d.ratings[b].score,988);
assert.match((await go('liga9','')).text,/1012/);
await go('sala9','bot velha 0');const solo=Object.values(d.rooms).find(r=>r.ids.includes('iris-nexus')&&!r.done);
await go('sala9','jogar '+solo.key+' 1');assert.equal(solo.moves.length,2);
await go('sala9','sair '+solo.key);
for(const size of [8,16]){
 assert.ok((await go('torneio9','novo velha '+size)).changed);
 for(const id of ids.slice(1,size))assert.ok((await go('torneio9','entrar',id)).changed);
 assert.equal((await go('sala9','novo velha',b)).changed,false);
 assert.equal((await go('torneio9','iniciar',b)).changed,false);
 assert.ok((await go('torneio9','tempo 30')).changed);
 assert.ok((await go('torneio9','iniciar')).changed);
 assert.equal(d.cup.pairs.length,size/2);
 for(let i=0;i<Math.log2(size);i++){now+=31000;assert.ok(nexusTick(state,now));}
 assert.equal(d.cup.phase,'done');assert.equal(d.cup.champion,ids[size-1]);assert.equal(d.cup.round,Math.log2(size));
}
const stored=JSON.parse(JSON.stringify(state));assert.ok((await nexusFeature({state:stored,id:a,name:'liga9',now})).text.includes('Liga Nexus'));
removeNexus(state,b);assert.equal(d.ratings[b],undefined);assert.ok(!Object.values(d.rooms).some(x=>x.ids.includes(b)));
assert.equal(state.game7.matches.old.keep,true);assert.ok(d.replays.length<=40);
console.log('Iris: Nexus rooms, spectator isolation, full replay, minimax, rating matchmaking, 8/16 player brackets, persistence and cleanup tests passed');
