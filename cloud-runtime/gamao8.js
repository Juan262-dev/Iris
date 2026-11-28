import {randomInt} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {recordGame} from './profileCard.js';
const DAY=86400000,out=(text,changed=false)=>({text,changed}),BOT='iris-gamao';
export function initialBackgammon(){
 const b=Array(24).fill(0);
 b[23]=2;b[12]=5;b[7]=3;b[5]=5;b[0]=-2;b[11]=-5;b[16]=-3;b[18]=-5;
 return {b,bar:[0,0],off:[0,0]};
}
const sign=p=>p===0?1:-1;
const home=(p,i)=>p===0?i<6:i>=18;
const distance=(p,i)=>p===0?i+1:24-i;
const allHome=(g,p)=>!g.bar[p]&&g.b.every((v,i)=>v*sign(p)<=0||home(p,i));
export function legalDie(g,p,d){
 const s=sign(p),dir=-s,from=g.bar[p]?[-1]:g.b.map((v,i)=>v*s>0?i:-1).filter(i=>i>=0),moves=[];
 for(const f of from){
  const t=f===-1?(p===0?24-d:d-1):f+dir*d;
  if(t>=0&&t<24){if(g.b[t]*s>=-1)moves.push({f,t,d});continue;}
  if(f<0||!allHome(g,p))continue;
  const dist=distance(p,f);
  if(d===dist||d>dist&&!g.b.some((v,i)=>v*s>0&&distance(p,i)>dist))moves.push({f,t:-2,d});
 }
 return moves;
}
export function applyBackgammon(g,p,m){
 const h={b:g.b.slice(),bar:g.bar.slice(),off:g.off.slice()},s=sign(p);
 if(m.f===-1)h.bar[p]--;else h.b[m.f]-=s;
 if(m.t===-2)h.off[p]++;
 else {if(h.b[m.t]===-s){h.b[m.t]=0;h.bar[1-p]++;}h.b[m.t]+=s;}
 return h;
}
// Search at most four dice. Require the maximum playable count and the higher
// die when only one of two distinct dice can be used.
export function playable(g,p,dice){
 function walk(h,ds){let best=0;const list=[];
  for(const d of new Set(ds))for(const m of legalDie(h,p,d)){
   const rest=ds.slice();rest.splice(rest.indexOf(d),1);
   const depth=1+(rest.length?walk(applyBackgammon(h,p,m),rest).count:0);
   if(depth>best){best=depth;list.length=0;}if(depth===best)list.push(m);
  }
  return {count:best,list};
 }
 const {count,list}=walk(g,dice);
 return count===1&&dice.length===2&&dice[0]!==dice[1]?list.filter(m=>m.d===Math.max(...list.map(x=>x.d))):list;
}
const name=m=> (m.f===-1?'bar':m.f+1)+' '+(m.t===-2?'fora':m.t+1)+' '+m.d;
const label=(g,p)=>g.ids[p]===BOT?'Íris':'Jogador '+(p+1);
function roll(g,choose){const a=choose(6)+1,b=choose(6)+1;g.dice=a===b?[a,a,a,a]:[a,b];g.rolled=true;}
function next(g){g.turn=1-g.turn;g.dice=[];g.rolled=false;}
function perform(g,m){Object.assign(g,applyBackgammon(g,g.turn,m));g.dice.splice(g.dice.indexOf(m.d),1);}
function finish(state,g,p){g.done=true;g.winner=p;for(const [i,id] of g.ids.entries())if(id!==BOT)recordGame(state,'gamao',id,i===p?'w':'l');}
function botScore(g,p,m){const h=applyBackgammon(g,p,m);return (h.off[p]-g.off[p])*30+(h.bar[1-p]-g.bar[1-p])*12+(g.bar[p]-h.bar[p])*15+(m.t>=0&&Math.abs(h.b[m.t])>=2?5:0)-(m.t>=0&&Math.abs(h.b[m.t])===1?4:0)+m.d;}
function runBot(state,g,choose){
 if(g.done||g.ids[g.turn]!==BOT)return '';
 roll(g,choose);const dice=g.dice.join(', '),moves=[];
 for(let i=0;i<4&&g.dice.length;i++){
  const choices=playable(g,g.turn,g.dice);if(!choices.length)break;
  const m=g.level==='facil'?choices[choose(choices.length)]:choices.slice().sort((a,b)=>botScore(g,g.turn,b)-botScore(g,g.turn,a))[0];
  moves.push(name(m));perform(g,m);if(g.off[g.turn]===15){finish(state,g,g.turn);break;}
 }
 if(!g.done)next(g);
 return 'Íris: dados '+dice+(moves.length?' • '+moves.join(' / '):' • sem jogadas.');
}
async function board(state,g,notice=''){
 const lines=[...(notice?[notice]:[])];
 if(!g.started)lines.push('Dois jogadores • :gamao entrar → iniciar','Ou :gamao bot facil / medio / dificil.');
 else {lines.push('Dados: '+(g.dice.join(', ')||'a lançar'),'Barra: '+g.bar.join(' / ')+' • Retiradas: '+g.off.join(' / '));
 if(!g.done&&g.rolled){const moves=playable(g,g.turn,g.dice);lines.push('Jogadas legais (origem destino dado): '+(moves.slice(0,16).map(name).join(' | ')||'nenhuma'));if(moves.length>16)lines.push('Use :gamao jogadas para todas.');}
 lines.push('Use dado, 24 18 6, bar 22 3 ou 1 fora 1.');}
 return game7Visual({title:'GAMÃO',sub:g.done?label(g,g.winner)+' venceu':g.started?'Vez: '+label(g,g.turn):'Sala de espera',command:':gamao',lines,backgammon:g.started?{b:g.b,bar:g.bar,off:g.off}:null},state.game7?.theme||'iris');
}
export function removeGamao(state,id){if(state.gamao8?.ids?.includes(id))delete state.gamao8;}
export async function gamao8({state,id,arg='',now=Date.now(),choose=randomInt}){
 arg=String(arg).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
 let g=state.gamao8;if(g?.expires<=now){delete state.gamao8;g=null;}
 const render=(notice='',changed=false)=>board(state,g,notice).then(v=>out(v,changed));
 if(arg==='novo'||/^bot(?: (facil|medio|dificil))?$/.test(arg)){
  if(g&&!g.done)return out('Partida ativa. Use mesa ou sair.');
  const bot=arg.startsWith('bot');g=state.gamao8={ids:bot?[id,BOT]:[id],level:arg.split(' ')[1]||'medio',started:bot,done:false,expires:now+DAY,turn:0,dice:[],rolled:false};
  if(bot)Object.assign(g,initialBackgammon());return render('',true);
 }
 if(!g)return out('Use :gamao novo ou :gamao bot medio.');
 if(!arg||['mesa','m','assistir'].includes(arg))return render();
 if(arg==='entrar'){if(g.started||g.ids.length!==1||g.ids.includes(id))return out('Inscrição indisponível.');g.ids.push(id);return render('Inscrito!',true);}
 if(!g.ids.includes(id))return out('Você é espectador.');
 if(arg==='sair'){delete state.gamao8;return out('Partida encerrada.',true);}
 if(arg==='iniciar'){if(g.started||g.ids.length!==2||g.ids[0]!==id)return out('Criador inicia com dois participantes.');Object.assign(g,initialBackgammon());g.started=true;return render('',true);}
 if(!g.started||g.done)return out('Partida não ativa.');
 if(arg==='jogadas')return out(g.rolled?playable(g,g.turn,g.dice).map(name).join('\n')||'Nenhuma jogada.':'Lance os dados primeiro.');
 if(g.ids[g.turn]!==id)return out('Aguarde seu turno.');
 if(arg==='dado'||arg==='d'){
  if(g.rolled)return out('Dados já lançados.');
  roll(g,choose);let notice='Dados: '+g.dice.join(', ');
  if(!playable(g,g.turn,g.dice).length){next(g);notice+=' • sem jogadas. '+runBot(state,g,choose);}
  g.expires=now+DAY;return render(notice,true);
 }
 if(!g.rolled)return out('Use :gamao dado primeiro.');
 const m=/^(bar|[1-9]|1[0-9]|2[0-4]) (fora|[1-9]|1[0-9]|2[0-4])(?: ([1-6]))?$/.exec(arg);
 if(!m)return out('Use origem destino dado. Ex.: 24 18 6.');
 const f=m[1]==='bar'?-1:Number(m[1])-1,t=m[2]==='fora'?-2:Number(m[2])-1;
 const candidates=playable(g,g.turn,g.dice).filter(x=>x.f===f&&x.t===t&&(!m[3]||x.d===Number(m[3])));
 if(candidates.length!==1)return out(candidates.length?'Informe o valor do dado.':'Jogada ilegal. Use :gamao jogadas.');
 perform(g,candidates[0]);let notice='Jogada válida.';
 if(g.off[g.turn]===15){finish(state,g,g.turn);notice=label(g,g.turn)+' retirou todas as peças!';}
 else if(!g.dice.length||!playable(g,g.turn,g.dice).length){next(g);notice+=' '+runBot(state,g,choose);}
 g.expires=now+DAY;return render(notice,true);
}
