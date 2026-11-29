import {randomInt} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {validUnoRoute} from './unoVisual.js';
import {recordGame} from './profileCard.js';
export const cardCatalog9={
 truco9:['Truco paulista','grupo','novo','entrar; pv; iniciar; jogar ID; truco; aceitar; correr; mesa; mao'],
 canastra9:['Canastra de trincas','grupo','novo','entrar; pv; iniciar; comprar; lixo; baixar IDs; ampliar N IDs; descartar ID'],
 buraco9:['Buraco aberto','grupo','novo','entrar; pv; iniciar; comprar; lixo; baixar IDs; ampliar N IDs; descartar ID']
};
export const cardGames9=Object.keys(cardCatalog9);
const DAY=86400000,out=(text,changed=false)=>({text,changed});
const norm=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
const rank=n=>(n-1)%13+1,suit=n=>Math.floor((n-1)/13)%4;
const suitNames=['♦','♠','♥','♣'],ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const label=n=>n>104?'★':ranks[rank(n)-1]+suitNames[suit(n)];
const visual=n=>({num:label(n),slot:n,color:suit(n)%2===0?0:3,used:false});
const shuffle=(a,choose)=>{for(let i=a.length-1;i>0;i--){const j=choose(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const team=(g,id)=>g.ids.indexOf(id)%2,tag=(g,id)=>'Jogador '+(g.ids.indexOf(id)+1);
const mode=n=>n==='truco9';
const legalId=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max;
const order=[4,5,6,7,12,11,13,1,2,3];
export function trucoStrength(n,vira){const i=order.indexOf(rank(n)),m=(order.indexOf(rank(vira))+1)%order.length;return i===m?20+suit(n):i;}
function trucoDeal(g,choose){
 g.deck=shuffle(Array.from({length:52},(_,i)=>i+1).filter(n=>order.includes(rank(n))),choose);
 g.hands=Object.fromEntries(g.ids.map(id=>[id,g.deck.splice(0,3)]));
 g.vira=g.deck.pop();g.turn=g.lead;g.trick=[];g.tricks=[];g.value=1;g.offer=null;g.lastRaise=null;
}
export function trickResult(g){const max=Math.max(...g.trick.map(x=>trucoStrength(x.card,g.vira))),top=g.trick.filter(x=>trucoStrength(x.card,g.vira)===max);const t=team(g,top[0].id);return top.every(x=>team(g,x.id)===t)?{team:t,lead:g.ids.indexOf(top[0].id)}:{team:-1,lead:g.turn};}
export function trucoHandWinner(tricks){
 const w=[tricks.filter(x=>x===0).length,tricks.filter(x=>x===1).length];
 if(w[0]>=2)return 0;if(w[1]>=2)return 1;
 if(tricks.length>=2){if(tricks[0]===-1&&tricks[1]>=0)return tricks[1];if(tricks[0]>=0&&tricks[1]===-1)return tricks[0];}
 if(tricks.length===3)return tricks.find(x=>x>=0)??-1;return null;
}
export function validMeld9(name,a,wild=false){
 if(!Array.isArray(a)||a.length<3||a.length>14||new Set(a).size!==a.length||a.some(n=>!legalId(n,wild?108:104)))return false;
 if(wild&&a.some(n=>n>104)){const natural=a.filter(n=>n<=104),j=a.length-natural.length;if(j!==1||natural.length<2)return false;if(name==='canastra9')return a.length<=8&&natural.every(n=>rank(n)===rank(natural[0]));if(a.length>13||!natural.every(n=>suit(n)===suit(natural[0])))return false;const r=natural.map(rank).sort((x,y)=>x-y);return new Set(r).size===r.length&&r.at(-1)-r[0]+1<=a.length;}
 if(name==='canastra9')return a.length<=8&&a.every(n=>rank(n)===rank(a[0]));
 if(a.length>13||!a.every(n=>suit(n)===suit(a[0])))return false;
 const r=a.map(rank).sort((x,y)=>x-y);return r.every((v,i)=>v===r[0]+i);
}
const value=n=>n>104?50:rank(n)===1?15:rank(n)>=8?10:5;
const bonus=m=>m.length>=7?(m.some(n=>n>104)?100:200):0;
function points(g,t){return g.melds[t].reduce((a,m)=>a+m.reduce((s,n)=>s+value(n),0)+bonus(m),0)-g.ids.filter(id=>team(g,id)===t).reduce((a,id)=>a+g.hands[id].reduce((s,n)=>s+value(n),0),0);}
function end(state,name,g,now,winner,notice){
 g.done=true;g.expires=now+3600000;g.result=notice;
 for(const id of g.ids)recordGame(state,name,id,winner===-1?'d':team(g,id)===winner?'w':'l');
}
function scoreTruco(state,g,now,w,choose){if(w>=0)g.scores[w]+=g.value;const notice=w<0?'Mão empatada.':'Equipe '+(w+1)+' ganhou '+g.value+' ponto(s).';if(g.scores.some(v=>v>=12)){end(state,'truco9',g,now,g.scores[0]>=12?0:1,notice+' Partida encerrada.');return;}g.lead=(g.lead+1)%g.ids.length;trucoDeal(g,choose);g.notice=notice;}
function startMeld(g,choose){g.deck=shuffle(Array.from({length:g.wild?108:104},(_,i)=>i+1),choose);g.hands=Object.fromEntries(g.ids.map(id=>[id,g.deck.splice(0,11)]));g.reserve=[g.deck.splice(0,11),g.deck.splice(0,11)];g.taken=[false,false];g.discard=[g.deck.pop()];g.melds=[[],[]];g.drawn=false;}
function endMeld(state,name,g,now){g.scores=[points(g,0),points(g,1)];end(state,name,g,now,g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1,'Rodada encerrada • '+g.scores.join(' × ')+' pontos.');}
function emptied(state,name,g,id,now){
 if(g.hands[id].length)return false;const t=team(g,id);
 if(!g.taken[t]){g.hands[id]=g.reserve[t].splice(0);g.taken[t]=true;g.notice='Equipe '+(t+1)+' recebeu o morto.';return true;}
 if(g.melds[t].some(m=>m.length>=7)){endMeld(state,name,g,now);return true;}return false;
}
async function publicBoard(state,name,g,notice=''){
 const lines=[...(notice?[notice]:[]),...g.ids.map(id=>tag(g,id)+' • Equipe '+(team(g,id)+1)+' • '+(g.started?g.hands[id].length+' cartas':validUnoRoute(g.routes[id])?'PV confirmado':'PV pendente'))];
 const view={title:cardCatalog9[name][0].toUpperCase(),sub:g.done?'Encerrado':g.started?'Vez: '+tag(g,g.ids[g.turn]):'Sala • 2 ou 4 jogadores',command:':'+name,lines};
 if(g.started&&mode(name)){lines.push('Placar: '+g.scores.join(' × ')+' • Mão vale '+g.value,'Vira: '+label(g.vira),'Vazas: '+g.tricks.map(t=>t<0?'empate':'Equipe '+(t+1)).join(' | '));if(g.offer)lines.push('Equipe '+(2-g.offer.team)+': aceitar ou correr ('+g.offer.value+' pontos).');view.tiles=g.trick.map(x=>visual(x.card));}
 if(g.started&&!mode(name)){lines.push('Monte: '+g.deck.length+' • Lixo: '+g.discard.length+' • Topo: '+(g.discard.length?label(g.discard.at(-1)):'—'),'Mortos: '+g.taken.map(v=>v?'usado':'disponível').join(' / '),'Pontos da mesa: '+g.melds.map(a=>a.reduce((s,m)=>s+m.reduce((q,n)=>q+value(n),0)+bonus(m),0)).join(' × '),g.drawn?'Baixar, ampliar ou descartar.':'Comprar ou lixo.');view.melds=g.melds.flatMap((a,t)=>a.map((m,i)=>m.map(visual)));for(let t=0;t<2;t++)lines.push('Equipe '+(t+1)+' jogos: '+(g.melds[t].map((m,i)=>(i+1)+': '+m.map(n=>label(n)+'#'+n).join(' ')).join(' | ')||'nenhum'));}
 if(!mode(name))lines.push(g.wild?'Variante com curingas • limpa 200 / suja 100':'Variante natural • sem curingas');if(!g.started)lines.push('Entre, confirme pv e aguarde iniciar.');if(g.done)lines.push(g.result);
 return game7Visual(view,state.game7?.theme||'iris');
}
async function privateHand(state,name,g,id){
 const cards=g.hands[id].slice().sort((a,b)=>suit(a)-suit(b)||rank(a)-rank(b)||a-b),pages=[];
 for(let i=0;i<Math.max(1,cards.length);i+=20)pages.push(await game7Visual({title:cardCatalog9[name][0].toUpperCase()+' • SUA MÃO',sub:'Página '+(Math.floor(i/20)+1)+' • '+cards.length+' cartas',command:':'+name,tiles:cards.slice(i,i+20).map(visual),lines:[g.ids[g.turn]===id?'Sua vez':'Aguarde sua vez',mode(name)?'Responda: jogar ID | truco | aceitar | correr':'Responda: comprar | lixo | baixar IDs | ampliar N IDs | descartar ID','IDs fixos abaixo das cartas. Sem apostas.']},state.game7?.theme||'iris'));
 return pages;
}
async function pack(state,name,g,notice='',ids=g.ids){const hands=[];if(!g.done)for(const id of ids)if(validUnoRoute(g.routes[id]))for(const content of await privateHand(state,name,g,id))hands.push({to:g.routes[id],content});return {unoDelivery:{game:name,public:await publicBoard(state,name,g,notice),private:hands}};}
export function removeCardGames9(state,id){for(const [k,g] of Object.entries(state.cardGames9||{}))if(g.ids.includes(id))delete state.cardGames9[k];}
export async function cardGame9({state,name,id,arg='',route=null,now=Date.now(),choose=randomInt}){
 if(!cardGames9.includes(name))return null;arg=norm(arg);const d=state.cardGames9??={};let g=d[name];if(g?.expires<=now){delete d[name];g=null;}
 if(!state.players?.[id])return out('Use :perfil antes de jogar.');
 if(arg==='novo'||!mode(name)&&arg==='novo curingas'){if(g&&!g.done)return out('Partida ativa.');d[name]={ids:[id],routes:{},wild:arg==='novo curingas',started:false,done:false,expires:now+600000};return out('Sala criada. :'+name+' entrar → pv → iniciar. 2 ou 4 jogadores, sem apostas.',true);}
 if(!g)return out('Use :'+name+' novo.');
 if(!arg||['mesa','m','placar','assistir'].includes(arg))return out(await publicBoard(state,name,g));
 if(arg==='entrar'){if(g.started||g.ids.includes(id)||g.ids.length>=4)return out('Inscrição indisponível.');g.ids.push(id);return out(await publicBoard(state,name,g,'Inscrito!'),true);}
 if(!g.ids.includes(id))return out('Você é espectador.');
 if(arg==='sair'){delete d[name];return out('Partida encerrada.',true);}
 if(g.done)return out('Partida encerrada. Use novo.');
 if(arg==='pv'){if(!validUnoRoute(route)||Object.entries(g.routes).some(([k,v])=>k!==id&&v===route))return out('Contato inválido.');g.routes[id]=route;return out(g.started?await pack(state,name,g,'Mão enviada.',[id]):'PV confirmado.',true);}
 if(arg==='iniciar'){if(g.started||g.ids[0]!==id||![2,4].includes(g.ids.length)||!g.ids.every(k=>validUnoRoute(g.routes[k])))return out('Criador inicia com 2 ou 4 participantes, todos com PV confirmado.');g.started=true;g.turn=0;g.lead=0;g.scores=[0,0];g.expires=now+DAY;if(mode(name))trucoDeal(g,choose);else startMeld(g,choose);return out(await pack(state,name,g,'Partida iniciada.'),true);}
 if(!g.started)return out('Aguardando início.');
 if(arg==='mao')return out(await pack(state,name,g,'Mão enviada.',[id]));
 if(mode(name)){
  const t=team(g,id),raises=[1,3,6,9,12];
  if(g.offer){if(t===g.offer.team)return out('Aguarde a equipe adversária.');if(arg==='aceitar'){g.value=g.offer.value;g.lastRaise=g.offer.team;g.offer=null;return out(await pack(state,name,g,'Truco aceito.'),true);}if(arg==='correr'){const w=g.offer.team;scoreTruco(state,g,now,w,choose);return out(await pack(state,name,g,g.notice||g.result),true);}return out('Responda aceitar ou correr.');}
  if(g.ids[g.turn]!==id)return out('Aguarde seu turno.');
  if(arg==='truco'){if(g.value===12||g.lastRaise===t)return out('Aumento indisponível.');g.offer={team:t,value:raises[raises.indexOf(g.value)+1]};return out(await pack(state,name,g,'Truco solicitado.'),true);}
  const m=/^jogar (\d{1,2})$/.exec(arg),n=m?Number(m[1]):0;if(!g.hands[id].includes(n))return out('Use jogar seguido de um ID da sua mão.');
  g.hands[id]=g.hands[id].filter(c=>c!==n);g.trick.push({id,card:n});g.turn=(g.turn+1)%g.ids.length;let notice='Carta jogada.';
  if(g.trick.length===g.ids.length){const r=trickResult(g);g.tricks.push(r.team);g.trick=[];g.turn=r.lead;const w=trucoHandWinner(g.tricks);if(w!==null){scoreTruco(state,g,now,w,choose);notice=g.result||g.notice;}else notice=r.team<0?'Vaza empatada.':'Equipe '+(r.team+1)+' venceu a vaza.';}
  g.expires=g.done?g.expires:now+DAY;return out(await pack(state,name,g,notice),true);
 }
 if(g.ids[g.turn]!==id)return out('Aguarde sua vez.');
 const t=team(g,id),hand=g.hands[id];let notice='';
 if(arg==='comprar'||arg==='lixo'){
  if(g.drawn)return out('Você já comprou neste turno.');
  if(arg==='lixo'){if(!g.discard.length)return out('Lixo vazio.');hand.push(...g.discard.splice(0));}
  else{if(!g.deck.length){endMeld(state,name,g,now);return out(await pack(state,name,g,g.result),true);}hand.push(g.deck.pop());}
  g.drawn=true;notice='Compra concluída.';
 }else{
 if(!g.drawn)return out('Compre antes de baixar ou descartar.');
 const meld=/^baixar ([0-9 ]+)$/.exec(arg),add=/^ampliar ([1-9]\d?) ([0-9 ]+)$/.exec(arg),discard=/^descartar (\d{1,3})$/.exec(arg);
 if(meld||add){const i=add?Number(add[1])-1:-1,ns=(meld?meld[1]:add[2]).split(' ').map(Number),old=add?g.melds[t][i]:[];if(!old||!ns.length||new Set(ns).size!==ns.length||!ns.every(n=>hand.includes(n))||!validMeld9(name,old.concat(ns),g.wild===true))return out('Combinação inválida. Nenhuma carta alterada.');if(hand.length===ns.length&&g.taken[t]&&!g.melds[t].some(m=>m.length>=7)&&old.length+ns.length<7)return out('Para bater, sua equipe precisa de uma canastra de sete cartas.');if(add)g.melds[t][i]=old.concat(ns);else g.melds[t].push(ns);g.hands[id]=hand.filter(n=>!ns.includes(n));notice='Combinação válida.';if(emptied(state,name,g,id,now))notice=g.result||g.notice;
 }else if(discard){const n=Number(discard[1]);if(!hand.includes(n))return out('Carta inválida.');if(hand.length===1&&g.taken[t]&&!g.melds[t].some(m=>m.length>=7))return out('Para bater, precisa de uma canastra de sete cartas.');g.hands[id]=hand.filter(c=>c!==n);g.discard.push(n);notice='Descarte concluído.';if(emptied(state,name,g,id,now))notice=g.result||g.notice;g.drawn=false;g.turn=(g.turn+1)%g.ids.length;
 }else return out('Use baixar IDs, ampliar N IDs ou descartar ID.');
 }
 g.expires=g.done?g.expires:now+DAY;return out(await pack(state,name,g,notice),true);
}
