import {randomInt} from 'node:crypto';
import {validUnoRoute} from './unoVisual.js';
import {recordGame} from './profileCard.js';
import {game7Visual} from './gameVisual.js';
const day=86400000,out=(text,changed=false)=>({text,changed});
const tiles=Array.from({length:106},(_,i)=>i>=104?{num:0,color:-1,id:i+1}:{num:i%13+1,color:Math.floor(i/13)%4,id:i+1});
const tile=n=>Number.isInteger(n)&&n>=1&&n<=106?tiles[n-1]:null;
const shuffle=(a,choose)=>{for(let i=a.length-1;i>0;i--){const j=choose(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
export function meldValue(ids){
 if(!Array.isArray(ids)||ids.length<3||ids.length>13||new Set(ids).size!==ids.length)return null;
 const ts=ids.map(tile);if(ts.some(x=>!x))return null;
 const normal=ts.filter(x=>x.num),jokers=ts.length-normal.length;
 if(!normal.length)return null;
 // A group consists of 3 or 4 distinct colors of the same number.
 if(ids.length<=4&&normal.every(x=>x.num===normal[0].num)&&new Set(normal.map(x=>x.color)).size===normal.length)return normal[0].num*ids.length;
 // A run consists of consecutive values in one color. Jokers fill missing values.
 if(normal.some(x=>x.color!==normal[0].color)||new Set(normal.map(x=>x.num)).size!==normal.length)return null;
 const lo=Math.min(...normal.map(x=>x.num)),hi=Math.max(...normal.map(x=>x.num));
 for(let start=Math.max(1,hi-ids.length+1);start<=Math.min(lo,14-ids.length);start++){const end=start+ids.length-1;if(normal.every(x=>x.num>=start&&x.num<=end))return (start+end)*ids.length/2;}
 return null;
}
export function validatePlay(g,id,groups,rearrange=false){
 if(!g.hands?.[id]||!Array.isArray(groups)||!groups.length||groups.length>35)return null;
 const own=new Set(g.hands[id]),old=g.table.flat(),oldSet=new Set(old),flat=groups.flat();
 if(flat.length>106||new Set(flat).size!==flat.length||groups.some(x=>meldValue(x)===null))return null;
 if(rearrange&&!g.opened[id])return null;
 if(flat.some(n=>!own.has(n)&&(!rearrange||!oldSet.has(n))))return null;
 if(rearrange&&old.some(n=>!flat.includes(n)))return null;
 const used=flat.filter(n=>own.has(n));if(!used.length)return null;
 if(!g.opened[id]&&groups.reduce((a,x)=>a+meldValue(x),0)<30)return null;
 return {used,table:rearrange?groups:g.table.concat(groups)};
}
const label=(g,k)=>'Jogador '+(g.ids.indexOf(k)+1);
const visualTile=n=>{const t=tile(n);return {slot:n,num:t.num||'★',color:t.color<0?3:t.color,used:false};};
const theme=s=>s.game7?.theme||'iris';
async function publicBoard(state,g,notice=''){
 const lines=[...(notice?[notice]:[]),g.started?'Monte: '+g.deck.length:'Confirme o privado antes de iniciar.',...g.ids.map(k=>label(g,k)+' • '+(g.started?g.hands[k].length+' peças'+(g.opened[k]?' • abriu':' • abertura pendente'):validUnoRoute(g.routes[k])?'PV confirmado':'PV pendente'))];
 if(g.started)lines.push('Jogar grupos: jogar 1 2 3 / 4 5 6','Reorganizar toda a mesa: reorganizar IDs / IDs','Cada grupo separado por /. Use os IDs nas peças.');
 else lines.push(':rummimulti entrar • pv • iniciar');
 return game7Visual({title:'RUMMIKUB • MESA',sub:g.done?'Encerrado':g.started?'Vez: '+label(g,g.ids[g.turn]):'Sala • 2–4 jogadores',command:':rummimulti',lines,melds:g.started?g.table.map(a=>a.map(visualTile)):[]},theme(state));
}
async function privateHand(state,g,id){
 const items=g.hands[id].slice().sort((a,b)=>tile(a).color-tile(b).color||tile(a).num-tile(b).num||a-b);
 return game7Visual({title:'RUMMIKUB • SUA MÃO',sub:g.ids[g.turn]===id?'Sua vez':'Aguarde seu turno',command:':rummimulti',tiles:items.map(visualTile),lines:[g.opened[id]?'Abertura concluída.':'Primeira jogada: mínimo de 30 pontos.', 'Responda a esta imagem: jogar 1 2 3 / 4 5 6','Ou comprar. Após abrir, reorganizar todos os IDs da mesa.','Os números # são IDs fixos, não valores.']},theme(state));
}
async function pack(state,g,notice='',ids=g.ids){return {unoDelivery:{game:'rummimulti',public:await publicBoard(state,g,notice),private:await Promise.all(ids.filter(k=>validUnoRoute(g.routes[k])).map(async k=>({to:g.routes[k],content:await privateHand(state,g,k)})))}};}
function finish(state,g,winners,notice,now){g.done=true;g.result=notice;g.expires=now+3600000;for(const id of g.ids)recordGame(state,'rummimulti',id,winners.length>1?winners.includes(id)?'d':'l':winners.includes(id)?'w':'l');}
export function removeRummi(state,id){if(state.rummi8?.ids?.includes(id))delete state.rummi8;}
export async function rummi8({state,id,arg='',route=null,now=Date.now(),choose=randomInt}){
 arg=String(arg).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
 let g=state.rummi8;if(g?.expires<=now){delete state.rummi8;g=null;}
 if(arg==='novo'){if(g&&!g.done)return out('Partida ativa.');state.rummi8={ids:[id],routes:{},started:false,expires:now+600000};return out('Rummikub multiplayer: :rummimulti entrar → pv → iniciar. 2 a 4 jogadores.',true);}
 if(!g)return out('Use :rummimulti novo.');
 if(['mesa','m','assistir',''].includes(arg))return out(await publicBoard(state,g,g.result||''));
 if(arg==='entrar'){if(g.started||g.ids.includes(id)||g.ids.length>=4)return out('Inscrição indisponível.');g.ids.push(id);return out(await publicBoard(state,g,'Inscrito!'),true);}
 if(!g.ids.includes(id))return out('Você é espectador.');
 if(arg==='sair'){delete state.rummi8;return out('Partida encerrada.',true);}
 if(g.done)return out('Partida encerrada. Use novo.');
 if(arg==='pv'){if(!validUnoRoute(route)||Object.entries(g.routes).some(([k,v])=>k!==id&&v===route))return out('Contato inválido.');g.routes[id]=route;return out(g.started?await pack(state,g,'Mão enviada no privado.',[id]):'PV confirmado.',true);}
 if(arg==='iniciar'){if(g.started||g.ids[0]!==id||g.ids.length<2||!g.ids.every(k=>validUnoRoute(g.routes[k])))return out('Criador inicia após todos confirmarem PV.');g.deck=shuffle(tiles.map(t=>t.id),choose);g.hands=Object.fromEntries(g.ids.map(k=>[k,g.deck.splice(0,14)]));g.opened=Object.fromEntries(g.ids.map(k=>[k,false]));g.table=[];g.turn=0;g.passes=0;g.started=true;g.expires=now+day;return out(await pack(state,g,'Partida iniciada!'),true);}
 if(!g.started)return out('Aguardando início.');
 if(arg==='mao'){if(!validUnoRoute(g.routes[id]))return out('Confirme :rummimulti pv.');return out(await pack(state,g,'Mão enviada no privado.',[id]));}
 if(g.ids[g.turn]!==id)return out('Aguarde sua vez.');
 if(arg==='comprar'||arg==='c'||arg==='passar'||arg==='p'){
 if((arg==='passar'||arg==='p')&&g.deck.length)return out('Ainda há peças no monte. Use comprar.');
 if(g.deck.length){g.hands[id].push(g.deck.pop());g.passes=0;}else g.passes++;
 g.turn=(g.turn+1)%g.ids.length;g.expires=now+day;
 if(g.passes>=g.ids.length){const sums=g.ids.map(k=>g.hands[k].reduce((a,n)=>a+(tile(n).num||30),0)),low=Math.min(...sums),w=g.ids.filter((_,i)=>sums[i]===low);finish(state,g,w,w.length===1?label(g,w[0])+' venceu por menor soma.':'Empate por menor soma.',now);return out(await publicBoard(state,g,g.result),true);}
 return out(await pack(state,g,'Turno concluído.'),true);
 }
 const m=/^(jogar|reorganizar) ([0-9 /]+)$/.exec(arg);if(!m)return out('Use jogar IDs / IDs, reorganizar IDs / IDs ou comprar.');
 const groups=m[2].split('/').map(x=>x.trim().split(/\s+/).map(Number));
 const result=validatePlay(g,id,groups,m[1]==='reorganizar');if(!result)return out('Combinação inválida: confira os IDs, grupos, sequências e abertura de 30 pontos. Nenhuma peça foi alterada.');
 g.table=result.table;g.hands[id]=g.hands[id].filter(n=>!result.used.includes(n));g.opened[id]=true;g.passes=0;
 if(!g.hands[id].length){finish(state,g,[id],label(g,id)+' venceu o Rummikub!',now);return out(await publicBoard(state,g,g.result),true);}
 g.turn=(g.turn+1)%g.ids.length;g.expires=now+day;return out(await pack(state,g,'Jogada válida.'),true);
}
