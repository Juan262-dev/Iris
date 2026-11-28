import assert from 'node:assert/strict';
import {game7,game7Tick,removeGames7} from './games7.js';
import {gameStats} from './profileCard.js';
import {gameCatalog} from './gameHub.js';
const [a,b,c,d]=['a','b','c','d'].map(x=>x.repeat(64));
const state={players:Object.fromEntries([a,b,c,d].map(id=>[id,{coins:0,xp:0}])),old:{keep:true}};
let now=1000000;
const go=(name,arg,id=a,extra={})=>game7({name,arg,state,id,now,choose:()=>0,...extra});
for(const name of ['reversi','pontinhos']){
 assert.ok((await go('torneio7','novo '+name)).changed);
 for(const id of [b,c,d])assert.ok((await go('torneio7','entrar',id)).changed);
 assert.equal((await go('torneio7','tempo 30',b)).changed,false);
 assert.ok((await go('torneio7','tempo 30')).changed);
 assert.ok((await go('torneio7','iniciar')).text.image);
 assert.deepEqual(state.game7.matches[name].ids,[a,b]);
 for(let i=0;i<3;i++){now+=31000;const tick=await game7Tick(state,now);assert.equal(tick.changed,true);assert.equal(tick.notices[0].name,name);}
 assert.equal(state.game7.tournament.champion,d);
 assert.equal(state.game7.tournament.phase,'done');
 assert.ok(gameStats(state,d)[name].w>=2);
 assert.ok((await go('torneio7','cancelar')).changed);
}
for(const name of ['conecta4','reversi','pontinhos']){
 assert.ok((await go(name,'coop medio')).changed);
 assert.equal((await go(name,'iniciar')).changed,false);
 await go(name,'entrar',b);
 assert.equal((await go(name,'entrar',c)).changed,false);
 assert.equal((await go(name,'tempo 0',b)).changed,false);
 await go(name,'tempo 0');await go(name,'iniciar');
 const g=state.game7.matches[name];
 assert.deepEqual(g.coopIds,[a,b]);assert.equal(g.deadline,0);
 let move=name==='conecta4'?'1':name==='reversi'?'d3':'h11';
 assert.equal((await go(name,move,b)).changed,false);
 assert.equal((await go(name,move,c)).changed,false);
 assert.ok((await go(name,move,a)).changed);
 assert.equal(g.coopTurn,1);
 assert.equal(g.turn,0);
 assert.equal((await go(name,move,a)).changed,false);
 assert.equal(g.lastMove.name,name);
 if(name==='conecta4'){
 const animation=await go('animacao7','conecta4');assert.ok(animation.text.video||animation.text.image);
 if(animation.text.video){assert.ok(animation.text.video.length<=1500000);assert.equal(animation.text.gifPlayback,true);}
 // End the match with a legal winning human move by the second teammate.
 g.b=Array(42).fill(0);g.b[35]=g.b[36]=g.b[37]=1;g.turn=0;
 assert.ok((await go(name,'4',b)).changed);assert.equal(g.done,true);
 assert.equal(gameStats(state,a).conecta4.w,1);assert.equal(gameStats(state,b).conecta4.w,1);
 }
 await go(name,'sair',b);assert.equal(state.game7.matches[name],undefined);
}
state.megaGames={uno:{discard:['v3'],hands:{[a]:['c4','b8']}}};
const uno=await go('animacao7','uno');assert.ok(uno.text.video||uno.text.image);assert.ok(!uno.text.caption.includes('b8'));
state.megaGames.uno.discard=[];
assert.equal(typeof (await go('animacao7','uno')).text,'string');
await go('conecta4','coop facil');await go('conecta4','entrar',b);await go('conecta4','iniciar');
removeGames7(state,b);assert.equal(state.game7.matches.conecta4,undefined);
assert.equal(state.old.keep,true);assert.match(gameCatalog.torneio7[3],/reversi/);
console.log('Iris: Evolution expanded automatic tournaments, configurable turns, cooperative team membership and scoring, bounded public animation tests passed');
