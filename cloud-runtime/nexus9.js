import {competitiveSnapshot,competitiveApply} from './competitive8.js';
import {randomBytes} from 'node:crypto';
import {game7Visual,publicMoveAnimation8} from './gameVisual.js';
import {recordGame} from './profileCard.js';
export const nexusNames=['nexus','sala9','fila9','torneio9','liga9','replay9'];
const DAY=86400000, BOT='iris-nexus', out=(text,changed=false)=>({text,changed});
const titles={conecta4:'Conecta 4',velha:'Jogo da velha'};
const code=()=>randomBytes(5).toString('hex');
const modes=['conecta4','velha'];
const db=s=>s.nexus9??={rooms:{},queue:{},ratings:{},cup:null,replays:[]};
const normalize=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/\s+/g,' ');
const label=(r,p)=>r.ids[p]===BOT?'Íris':'Jogador '+(p+1);
const dims=k=>k==='conecta4'?[7,6,4]:[3,3,3];
function choices(b,k){const [w,h]=dims(k);return k==='conecta4'?Array.from({length:w},(_,i)=>i).filter(i=>!b[i]):b.map((v,i)=>v?-1:i).filter(i=>i>=0);}
function placed(b,k,m,side){const a=b.slice();if(k==='conecta4'){for(let i=5;i>=0;i--)if(!a[i*7+m]){a[i*7+m]=side;return a;}}else if(!a[m]){a[m]=side;return a;}return null;}
export function victor(b,k){const [w,h,n]=dims(k);for(let r=0;r<h;r++)for(let c=0;c<w;c++){const s=b[r*w+c];if(!s)continue;for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){let yes=true;for(let j=1;j<n;j++){const x=c+dx*j,y=r+dy*j;if(x<0||x>=w||y<0||y>=h||b[y*w+x]!==s){yes=false;break;}}if(yes)return s;}}return b.every(Boolean)?0:null;}
export function nexusBest(b,k,side=2){
 const depth=k==='velha'?9:5;
 function score(a,turn,n,alpha,beta){const v=victor(a,k);if(v!==null)return v===side?100+n:v===0?0:-100-n;if(!n){if(k!=='conecta4')return 0;let h=0;
 for(let y=0;y<6;y++)for(let x=0;x<7;x++)for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){const xx=x+dx*3,yy=y+dy*3;if(xx<0||xx>=7||yy<0||yy>=6)continue;let own=0,opp=0;for(let j=0;j<4;j++){const v=a[(y+dy*j)*7+x+dx*j];if(v===side)own++;else if(v===3-side)opp++;}if(!opp)h+=[0,1,4,12,0][own];if(!own)h-=[0,1,4,14,0][opp];}return Math.max(-90,Math.min(90,h));}
 let best=turn===side?-Infinity:Infinity;for(const m of choices(a,k)){const x=score(placed(a,k,m,turn),3-turn,n-1,alpha,beta);if(turn===side){best=Math.max(best,x);alpha=Math.max(alpha,best);}else{best=Math.min(best,x);beta=Math.min(beta,best);}if(beta<=alpha)break;}return best;}
 const opts=choices(b,k).sort((a,b)=>Math.abs(a-(k==='velha'?4:3))-Math.abs(b-(k==='velha'?4:3)));let best=-Infinity,move=opts[0];for(const m of opts){const v=score(placed(b,k,m,side),3-side,depth-1,-Infinity,Infinity);if(v>best){best=v;move=m;}}return move;
}
const rating=(d,id)=>d.ratings[id]?.score??1000;
const division=n=>n>=1500?'Diamante':n>=1300?'Ouro':n>=1100?'Prata':'Bronze';
function rank(d,ids,w){if(ids.includes(BOT))return;const a=rating(d,ids[0]),b=rating(d,ids[1]),e=1/(1+10**((b-a)/400)),v=w===0?.5:w===1?1:0,delta=Math.round(24*(v-e));for(let i=0;i<2;i++){const p=d.ratings[ids[i]]??={score:1000,played:0};p.score=Math.min(2500,Math.max(100,p.score+(i===0?delta:-delta)));p.played++;const k=w===0?'d':w===i+1?'w':'l';p[k]=(p[k]||0)+1;p.peak=Math.max(p.peak||1000,p.score);}}
function make(d,k,ids,now,seconds=90,cup=false,ranked=false){for(const [key,r] of Object.entries(d.rooms))if(r.done&&Object.keys(d.rooms).length>=48)delete d.rooms[key];let key=code();while(Object.hasOwn(d.rooms,key))key=code();const [w,h]=dims(k);const r={key,k,ids:ids.slice(),b:Array(w*h).fill(0),turn:0,moves:[],started:ids.length===2,done:false,seconds,cup,ranked,deadline:ids.length===2&&seconds?now+seconds*1000:0,expires:now+DAY};d.rooms[key]=r;return r;}
function active(d,id){return Object.values(d.rooms).some(r=>!r.done&&r.ids.includes(id));}
function reserved(d,id){return !!d.cup&&['lobby','playing'].includes(d.cup.phase)&&d.cup.ids.includes(id);}
function board(state,r,notice='',replay=false,steps=r.moves.length,before=null){let b=r.b;if(replay){b=Array(dims(r.k)[0]*dims(r.k)[1]).fill(0);for(const m of r.moves.slice(0,steps))b=placed(b,r.k,m.m,m.side);}
 const [cols,rows]=dims(r.k);const view={title:titles[r.k].toUpperCase()+' • NEXUS',sub:replay?'Replay '+steps+'/'+r.moves.length:r.done?'Partida encerrada':r.started?'Vez: '+label(r,r.turn):'Sala aguardando jogador',command:':sala9',grid:{cols,rows,kind:r.k==='velha'?'cells':'discs',values:b.map((v,i)=>v?r.k==='velha'?(v===1?'X':'O'):String(v):r.k==='velha'?String(i+1):'')},lines:[...(notice?[notice]:[]),'Sala '+r.key+' • '+r.moves.length+' jogadas',r.done?r.result||'Encerrada':r.started?'Turno: '+(r.seconds?r.seconds+' s':'sem limite'):'Use :sala9 entrar '+r.key,'Jogar: :sala9 jogar '+r.key+' 1',':sala9 desistir '+r.key,':sala9 ver '+r.key+' | :replay9 '+r.key+' 0']};const theme=state.game7?.theme||'iris';return before&&r.k==='conecta4'&&state.nexus9?.animate===true?publicMoveAnimation8(view,{name:'conecta4',b:before},theme):game7Visual(view,theme);}
function startRound(d,now){const c=d.cup;c.pairs=[];c.winners=[];for(let i=0;i<c.pending.length;i+=2)c.pairs.push({ids:c.pending.slice(i,i+2),room:null,winner:null,draws:0});c.pending=[];c.round++;for(const pair of c.pairs){pair.room=make(d,c.k,pair.ids,now,c.seconds,true,true).key;}}
function advance(d,r,w,now){const c=d.cup;if(!r.cup||c?.phase!=='playing')return;const p=c.pairs.find(x=>x.room===r.key);if(!p)return;if(w===0){p.draws++;if(p.draws>=3){c.phase='cancelled';for(const x of c.pairs){const g=d.rooms[x.room];if(g&&!g.done){g.done=true;g.result='Torneio encerrado após empates.';g.expires=now+3600000;}}return;}p.room=make(d,r.k,p.ids.slice().reverse(),now,c.seconds,true,true).key;return;}p.winner=r.ids[w-1];if(c.pairs.every(x=>x.winner)){const next=c.pairs.map(x=>x.winner);if(next.length===1){c.champion=next[0];c.phase='done';}else{c.pending=next;startRound(d,now);}}}
function finish(state,d,r,w,now,reason=''){r.done=true;r.winner=w;r.result=reason||(w===0?'Empate.':label(r,w-1)+' venceu!');r.expires=now+3600000;r.deadline=0;
 const game=r.k==='velha'?'velhadupla':'conecta4',before=competitiveSnapshot(state,game);if(r.ranked)rank(d,r.ids,w);for(const [i,id] of r.ids.entries())if(id!==BOT)recordGame(state,game,id,w===0?'d':w===i+1?'w':'l');competitiveApply(state,game,before,now);
 // Public moves only. Do not retain account identifiers in archived replays.
 d.replays.push({key:r.key,k:r.k,moves:r.moves.map(x=>({...x})),b:r.b.slice(),done:true,result:r.result,ids:['P1','P2'],seconds:r.seconds});if(d.replays.length>40)d.replays.shift();
 advance(d,r,w,now);
}
function move(state,d,r,m,now){const b=placed(r.b,r.k,m,r.turn+1);if(!b)return false;r.moves.push({m,side:r.turn+1});r.b=b;const w=victor(b,r.k);if(w!==null)finish(state,d,r,w,now);else{r.turn=1-r.turn;r.deadline=r.seconds?now+r.seconds*1000:0;r.expires=now+DAY;}return true;}
export function nexusTick(state,now=Date.now()){const d=state.nexus9;if(!d)return false;let changed=false;if(d.cup?.phase==='lobby'&&d.cup.expires&&d.cup.expires<=now){d.cup.phase='cancelled';changed=true;}for(const [id,q] of Object.entries(d.queue))if(q.until<=now){delete d.queue[id];changed=true;}for(const [k,r] of Object.entries(d.rooms)){if(r.started&&!r.done&&r.deadline&&r.deadline<=now){finish(state,d,r,2-r.turn,now,'Tempo esgotado • '+label(r,1-r.turn)+' venceu.');changed=true;}else if(r.expires<=now){if(!r.done&&r.cup&&d.cup?.phase==='playing')d.cup.phase='cancelled';delete d.rooms[k];changed=true;}}return changed;}
export function removeNexus(state,id){const d=state.nexus9;if(!d)return;delete d.ratings[id];delete d.queue[id];if(d.cup?.ids.includes(id)){for(const [k,r] of Object.entries(d.rooms))if(r.cup)delete d.rooms[k];delete d.cup;}for(const [k,r] of Object.entries(d.rooms))if(r.ids.includes(id))delete d.rooms[k];}
export async function nexusFeature({state,id,name,arg='',owner=false,now=Date.now(),web=false}){
 if(!nexusNames.includes(name))return null;arg=normalize(arg);const d=db(state),clean=nexusTick(state,now),reply=(s,c=false)=>out(s,c||clean);
 const render=(r,notice='',changed=false,replay=false,steps=r.moves.length,before=null)=>web?Promise.resolve(reply(notice||'Mesa atualizada.',changed)):board(state,r,notice,replay,steps,before).then(v=>reply(v,changed));
 const count=()=>Object.values(d.rooms).filter(r=>!r.done).length;
 if(name==='nexus')return reply('Íris Cloud 9.0 Nexus • Game Center\n:sala9 novo conecta4 90 | velha 0\n:sala9 bot velha\n:fila9 conecta4 | velha | sair\n:torneio9 novo conecta4 8 | velha 16\n:liga9 • :replay9 lista\nPortal web: :web9 (código no privado). Salas locais ao grupo. :inter9 ajuda para copas entre grupos autorizados. Sem apostas.');
 if(name==='replay9'){if(!arg||arg==='lista')return reply('Replays recentes:\n'+(d.replays.slice(-10).reverse().map(r=>r.key+' • '+titles[r.k]+' • '+r.moves.length+' jogadas').join('\n')||'Nenhum.'));const m=/^([a-f0-9]{10}) (\d{1,2})$/.exec(arg),r=m&&(d.replays.find(r=>r.key===m[1])||d.rooms[m[1]]);if(!r||Number(m[2])>r.moves.length)return reply('Use :replay9 lista e :replay9 código número (0 até total).');return render(r,'Histórico público, sem dados de conta.',false,true,Number(m[2]));}
 if(!state.players?.[id])return reply('Use :perfil para entrar nas atividades Nexus.');
 if(name==='liga9'){const p=d.ratings[id]||{score:1000,played:0};return reply('Liga Nexus • '+division(p.score)+'\nSeu nível: '+p.score+' • '+p.played+' partidas ranqueadas\nResultados desde esta atualização: '+(p.w||0)+' V / '+(p.l||0)+' D / '+(p.d||0)+' E • Pico '+(p.peak||p.score)+'\nRanking anônimo:\n'+(Object.values(d.ratings).sort((a,b)=>b.score-a.score).slice(0,10).map((x,i)=>(i+1)+'º • '+x.score+' • '+division(x.score)).join('\n')||'Sem resultados.'));}
 if(name==='fila9'){if(arg==='sair'){delete d.queue[id];return reply('Você saiu da fila.',true);}const m=/^(conecta4|velha)(?: (precisa|ampla))?$/.exec(arg);if(!m)return reply('Use :fila9 conecta4 precisa ou :fila9 velha ampla; sair.');const game=m[1],wide=m[2]==='ampla';if(active(d,id)||reserved(d,id)||count()>=16)return reply('Encerre a partida ou inscrição atual.');const peers=Object.entries(d.queue).filter(([k,q])=>k!==id&&q.k===game&&state.players[k]&&!active(d,k)&&!reserved(d,k)&&Math.abs(rating(d,k)-rating(d,id))<=(wide&&q.wide?400:200)).sort(([a],[b])=>Math.abs(rating(d,a)-rating(d,id))-Math.abs(rating(d,b)-rating(d,id)));if(peers.length){const other=peers[0][0];delete d.queue[id];delete d.queue[other];return render(make(d,game,[other,id],now,90,false,true),'Partida ranqueada encontrada!',true);}if(Object.keys(d.queue).length>=32&&!d.queue[id])return reply('Fila cheia.');d.queue[id]={k:game,wide,until:now+600000};return reply('Na fila por 10 minutos. Faixa: ±200; '+(wide?'até ±400 se ambos optarem por ampla.':'busca precisa.')+' Use :fila9 sair.',true);}
 if(name==='torneio9'){let c=d.cup;const m=/^novo (conecta4|velha) (8|16)$/.exec(arg);if(m){if(c&&['lobby','playing'].includes(c.phase))return reply('Já existe torneio ativo.');if(active(d,id))return reply('Encerre sua partida.');d.cup={k:m[1],size:Number(m[2]),ids:[id],phase:'lobby',round:0,seconds:90,pairs:[],pending:[],expires:now+DAY};delete d.queue[id];return reply('Torneio criado! :torneio9 entrar • '+m[2]+' vagas.',true);}if(!c)return reply('Use :torneio9 novo conecta4 8 ou velha 16.');
 if(arg==='entrar'){if(c.phase!=='lobby'||c.ids.includes(id)||c.ids.length>=c.size||active(d,id))return reply('Inscrição indisponível.');c.ids.push(id);delete d.queue[id];return reply('Inscritos: '+c.ids.length+'/'+c.size,true);}
 if(arg==='sair'){if(c.phase!=='lobby'||!c.ids.includes(id)||c.ids[0]===id)return reply('Criador pode cancelar; saída somente antes do início.');c.ids=c.ids.filter(x=>x!==id);return reply('Inscrição removida.',true);}
 if(arg==='cancelar'){if(c.ids[0]!==id&&!owner)return reply('Somente criador ou responsável.');for(const [k,r] of Object.entries(d.rooms))if(r.cup)delete d.rooms[k];c.phase='cancelled';return reply('Torneio encerrado.',true);}
 if(/^tempo (30|60|90|120|180)$/.test(arg)){if(c.phase!=='lobby'||c.ids[0]!==id)return reply('Somente criador antes do início.');c.seconds=Number(arg.split(' ')[1]);return reply('Tempo salvo.',true);}
 if(arg==='iniciar'){if(c.phase!=='lobby'||c.ids[0]!==id||c.ids.length!==c.size||count()+c.size/2>16)return reply('Criador inicia com todas as vagas preenchidas e salas disponíveis.');c.phase='playing';c.pending=c.ids.slice();startRound(d,now);return reply('Torneio iniciado. :torneio9 ver para os códigos das salas.',true);}
 return reply('Torneio '+titles[c.k]+' • '+c.phase+' • '+c.ids.length+'/'+c.size+'\nFase '+c.round+'\n'+c.pairs.map(p=>p.ids.map(k=>'P'+(c.ids.indexOf(k)+1)).join(' × ')+' • '+p.room+(p.winner?' • vencedor P'+(c.ids.indexOf(p.winner)+1):'')).join('\n')+(c.champion?'\nCampeão P'+(c.ids.indexOf(c.champion)+1):''));
 }
 if(name==='sala9'){
 if(/^animacao (on|off)$/.test(arg)){if(!owner)return reply('Somente responsável.');d.animate=arg.endsWith('on');return reply(d.animate?'Animações do Conecta 4 Nexus ativadas.':'Animações desativadas.',true);}
 const m=/^(novo|bot) (conecta4|velha)(?: (0|30|60|90|120|180))?$/.exec(arg);
 if(m){if(active(d,id)||reserved(d,id)||count()>=16)return reply('Limite de salas ou atividade atual.');delete d.queue[id];return render(make(d,m[2],m[1]==='bot'?[id,BOT]:[id],now,Number(m[3]??90)), 'Sala criada.',true);}
 if(!arg||arg==='lista')return reply('Salas abertas:\n'+(Object.values(d.rooms).filter(r=>!r.done).map(r=>r.key+' • '+titles[r.k]+' • '+r.ids.length+'/2').join('\n')||'Nenhuma.'));
 const cmd=/^(entrar|ver|jogar|sair|desistir) ([a-f0-9]{10})(?: ([1-9]))?$/.exec(arg),r=cmd&&d.rooms[cmd[2]];if(!r)return reply('Use :sala9 lista ou :sala9 novo conecta4 90.');
 if(cmd[1]==='ver')return render(r);
 if(cmd[1]==='entrar'){if(r.started||r.done||active(d,id)||reserved(d,id))return reply('Sala indisponível.');delete d.queue[id];r.ids.push(id);r.started=true;r.deadline=r.seconds?now+r.seconds*1000:0;return render(r,'Partida iniciada!',true);}
 if(!r.ids.includes(id))return reply('Você é espectador.');
 if(cmd[1]==='desistir'){if(!r.started||r.done)return reply('Partida não está em andamento.');const other=1-r.ids.indexOf(id);finish(state,d,r,other+1,now,label(r,1-other)+' desistiu. '+label(r,other)+' venceu.');return render(r,'Desistência registrada.',true);}
 if(cmd[1]==='sair'){if(r.cup||r.ranked&&r.started)return reply('Partida ranqueada: conclua ou aguarde o limite do turno.');delete d.rooms[r.key];return reply('Sala encerrada.',true);}
 if(!r.started||r.done||r.ids[r.turn]!==id)return reply('Não é sua vez ou partida encerrada.');
 const n=Number(cmd[3])-1;if(!choices(r.b,r.k).includes(n))return reply('Jogada inválida.');const before=r.b.slice();move(state,d,r,n,now);if(!r.done&&r.ids[r.turn]===BOT)move(state,d,r,nexusBest(r.b,r.k,r.turn+1),now);return render(r,'Jogada registrada.',true,false,r.moves.length,before);
 }
 return reply(null);
}
