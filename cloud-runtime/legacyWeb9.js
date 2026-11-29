import {Chess} from 'chess.js';
import {createHmac} from 'node:crypto';
import {megaGame} from './megaGames.js';
import {game4} from './games4.js';
import {makePersistentChess} from './persistentChess.js';
export const legacyWebGames=['uno','domino','xadrez'];
const version=(key,g)=>createHmac('sha256',key).update(JSON.stringify(g)).digest('hex').slice(0,32);
export function legacyWebView(state,id,key,allowed,now=Date.now()){
 const result={};
 for(const game of ['uno','domino']){
 if(!allowed.includes(game))continue;
 const g=game==='uno'?state.megaGames?.uno:state.games4?.domino;
 if(!g||g.expires<=now){result[game]={active:false};continue;}
 const side=g.ids.indexOf(id),member=side>=0,started=!!g.hands;
 const v={active:true,member,side:side+1,started,turn:started?g.turn+1:0,count:g.ids.length,counts:started?g.ids.map(k=>g.hands[k].length):[],version:version(key,g)};
 if(started&&game==='uno'){v.top=g.discard.at(-1);v.color=g.color;if(member)v.hand=g.hands[id].map((card,i)=>({slot:i+1,card}));}
 if(started&&game==='domino'){v.chain=g.chain.map(t=>t.slice());if(member)v.hand=g.hands[id].map((t,i)=>({slot:g.slots?.[id]?.[t.slice().sort((a,b)=>a-b).join('-')]??i+1,card:t.join('–')}));}
 result[game]=v;
 }
 if(allowed.includes('xadrez')){
 const d=state.chess,duel=d?.duel?.expires>now?d.duel:null,member=duel&&(duel.white===id||duel.black===id),solo=d?.solo?.[id],g=member?duel:solo?.expires>now?solo:duel;
 if(!g)result.xadrez={active:false};
 else{const c=new Chess();for(const m of g.moves)c.move({from:m.slice(0,2),to:m.slice(2,4),...(m.length===5?{promotion:m[4]}:{})});
 const side=g===duel?(g.white===id?'w':g.black===id?'b':null):'w';
 result.xadrez={active:true,member:!!side,side,started:g!==duel||!!g.black,turn:c.turn(),board:c.board().flat().map(p=>p?p.color+p.type:''),version:version(key,g),check:c.isCheck(),moves:g.moves.length};
 }
 }
 return result;
}
export function legacyWebArg(input){
 if(input?.action!=='legacy'||!legacyWebGames.includes(input.game)||typeof input.arg!=='string'||input.arg.length>40)return null;
 const arg=input.arg.trim().toLowerCase();
 const patterns={uno:/^(?:comprar|gritar|pos [1-9]\d?(?: (?:vermelho|azul|verde|amarelo))?)$/,domino:/^(?:comprar|passar|(?:[1-9]|1[0-9]|2[0-8])(?: [ed])?)$/,xadrez:/^(?:[a-h][1-8][a-h][1-8][qrbn]?)$/};
 return patterns[input.game].test(arg)?arg:null;
}
export async function legacyWebMove({state,s,jid,id,actor,input,allowed,now=Date.now()}){
 const arg=legacyWebArg(input),view=legacyWebView(state,id,s.key,allowed,now),v=view[input.game];
 if(!arg||!v?.member||!v.started)return {ok:false,notice:'Partida ou jogada indisponível.',changed:false};
 if(v.version!==input.version)return {ok:false,notice:'Mesa alterada. Atualize antes de jogar.',changed:false,conflict:true};
 if(input.game==='xadrez'){
 let changed=false;const chess=makePersistentChess({readGroup:async()=>({s,state}),save:async()=>{changed=true;},now:()=>now});
 const r=await chess({jid,actor,arg});
 return {ok:changed,changed,notice:typeof r==='string'?r:r?.caption||'Jogada registrada.'};
 }
 const fn=input.game==='uno'?megaGame:game4,r=await fn({state,id,name:input.game,arg,now});
 // Never return private message deliveries, images or group identifiers to a browser.
 return {ok:r.changed===true,changed:r.changed===true,notice:r.changed?'Jogada registrada. Atualize a mesa no WhatsApp se necessário.':typeof r.text==='string'?r.text:'Jogada indisponível.'};
}
