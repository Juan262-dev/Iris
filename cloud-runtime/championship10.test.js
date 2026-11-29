import assert from 'node:assert/strict';
import {nexusFeature,nexusTick,removeNexus} from './nexus9.js';
import {groupSchedule10,standings10,qualifiers10,publicCup10} from './championship10.js';
import {webView9} from './webGaming9.js';
import {parseExtra} from './features.js';
import {gameCommands} from './gameHub.js';
const ids=Array.from({length:17},(_,i)=>(i+1).toString(16).padStart(64,'0'));
assert.equal(parseExtra(':torneio10 tabela',true).name,'torneio10');assert.ok(gameCommands.has('torneio10'));
assert.equal(new Set(groupSchedule10.flat().map(p=>p.slice().sort().join('-'))).size,6);
for(const size of [8,16]){
 const state={players:Object.fromEntries(ids.map(id=>[id,{}])),old:{keep:true}};
 let now=1000000;const go=(id,name,arg,owner=false)=>nexusFeature({state,id,name,arg,owner,now,web:true});
 const host=ids[0];assert.ok((await go(host,'torneio10','novo velha '+size)).changed);
 const d=state.nexus9,c=d.cup;
 for(const id of ids.slice(1,size))assert.ok((await go(id,'torneio10','entrar')).changed);
 assert.equal((await go(ids[size],'torneio10','entrar')).changed,false);
 assert.equal((await go(ids[1],'torneio10','iniciar')).changed,false);
 assert.ok((await go(host,'torneio10','tempo 30')).changed);
 assert.ok((await go(host,'torneio10','iniciar')).changed);
 assert.equal(c.groups.length,size/4);assert.equal(c.stage,'groups');assert.equal(c.groupRound,1);
 assert.equal(new Set(c.groups.flatMap(g=>g.ids)).size,size);
 assert.equal((await go(host,'torneio9','novo velha 8')).changed,false);
 assert.equal((await go(ids[1],'sala9','novo velha')).changed,false);
 const seen=new Set();
 for(let round=1;round<=3;round++){
  assert.equal(c.groupRound,round);assert.equal(c.pairs.length,size/2);
  const pairs=c.pairs.slice();assert.equal(new Set(pairs.flatMap(p=>p.ids)).size,size);
  for(const [i,p] of pairs.entries()){
   const k=p.ids.slice().sort().join('-');assert.ok(!seen.has(k));seen.add(k);
   if(round===1&&i===0){
    const moves=[1,2,3,5,4,6,8,7,9];
    for(const [j,m] of moves.entries())assert.ok((await go(p.ids[j%2],'sala9','jogar '+p.room+' '+m)).changed);
    assert.equal(d.rooms[p.room].winner,0);assert.equal(p.settled,true);
    for(const id of p.ids)assert.equal(c.groups[p.group].rows.find(r=>r.id===id).points,1);
   }else{
    assert.ok((await go(p.ids[1],'sala9','desistir '+p.room)).changed);
    assert.equal((await go(p.ids[1],'sala9','desistir '+p.room)).changed,false);
   }
  }
 }
 assert.equal(seen.size,size*3/2);assert.equal(c.stage,'knockout');
 for(const g of c.groups){assert.ok(g.rows.every(r=>r.played===3&&r.points===r.w*3+r.d&&r.w+r.d+r.l===3));}
 assert.equal(c.pairs.length,size/4);
 const next=qualifiers10(c);assert.equal(new Set(next).size,size/2);assert.deepEqual(c.pairs.flatMap(p=>p.ids),next);
 const pv=webView9(state,ids[size],now).championship;assert.equal(pv.groups.length,size/4);assert.ok(!JSON.stringify(pv).includes(host));
 assert.match((await go(host,'torneio10','tabela')).text,/Grupo A/);
 while(c.phase==='playing'){
  for(const p of c.pairs.slice())assert.ok((await go(p.ids[1],'sala9','desistir '+p.room)).changed);
 }
 assert.equal(c.phase,'done');assert.equal(c.stage,'finished');assert.ok(next.includes(c.champion));assert.ok(publicCup10(c).champion.startsWith('P'));
 assert.equal(state.old.keep,true);assert.ok(Object.keys(d.rooms).length<=48);assert.ok(d.replays.length<=40);
 assert.equal(publicCup10(JSON.parse(JSON.stringify(c))).champion,publicCup10(c).champion);
}
const state={players:Object.fromEntries(ids.map(id=>[id,{}]))};let now=1000000;
const go=(id,name,arg)=>nexusFeature({state,id,name,arg,now,web:true});
await go(ids[0],'torneio10','novo conecta4 8');for(const id of ids.slice(1,8))await go(id,'torneio10','entrar');await go(ids[0],'torneio10','tempo 30');await go(ids[0],'torneio10','iniciar');
const d=state.nexus9,c=d.cup;now+=31000;assert.ok(nexusTick(state,now));assert.equal(c.groupRound,2);assert.ok(c.groups.flatMap(g=>g.rows).every(r=>r.points===1));assert.equal(Object.keys(d.ratings).length,0);
assert.ok((await go(ids[1],'torneio10','sair')).changed);assert.equal(c.phase,'cancelled');assert.ok(Object.values(d.rooms).every(r=>r.done));
removeNexus(state,ids[1]);assert.equal(d.cup,undefined);
console.log('Iris: Quantum Championship 8/16 players, complete round-robin, group draws, scoring, crossed knockout, anonymous tables, timeouts and withdrawal tests passed');
