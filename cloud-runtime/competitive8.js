import {randomBytes} from 'node:crypto';
import {gameStats} from './profileCard.js';
import {game7Visual} from './gameVisual.js';
const allowed=new Set('uno xadrez velhadupla velha naval damas memoria detetive stop coop forca numero ppt quiz encoded inverse campeonato ludo sudoku termo domino unobot cruzadas 2048 quizmulti batalhaconhecimento tesouro bingoeducativo conecta4 reversi mastermind nonograma rummikub rummimulti gamao imagemeacao pontinhos deslizante diferencas quizmusical investigacao campominado kenken kakuro mahjong cobrinha tetris quizbandeiras quizgeografia escape casos paciencia batalhapalavras logicacoop quizmilhao gartic9 futebol9 truco9 canastra9 buraco9'.split(' '));
export const competitive8=['temporadacompetitiva','rankequipe8','segredos8','passaporte8'];
const month=now=>new Date(now).toISOString().slice(0,7);
const db=(state,now)=>{const d=state.competitive8??={month:month(now),players:{},teams:{},archive:[]};if(d.month!==month(now)){d.archive.unshift({month:d.month,top:Object.values(d.players).map(p=>p.points).sort((a,b)=>b-a).slice(0,10)});d.archive=d.archive.slice(0,3);d.month=month(now);d.players={};d.teams={};}return d;};
export function competitiveSnapshot(state,game){if(!allowed.has(game))return null;return Object.fromEntries(Object.keys(state.players||{}).map(id=>[id,gameStats(state,id)[game]||{}]));}
export function competitiveApply(state,game,before,now=Date.now()){
 if(!before||!allowed.has(game))return false;
 let d,changed=false;
 for(const [id,old] of Object.entries(before)){
 if(!state.players?.[id])continue;
 const current=gameStats(state,id)[game]||{},delta=k=>Math.max(0,Math.min(1,(current[k]||0)-(old[k]||0))),w=delta('w'),l=delta('l'),draw=delta('d'),c=delta('c');
 if(!w&&!l&&!draw&&!c)continue;
 d??=db(state,now);const p=d.players[id]??={points:0,w:0,l:0,d:0,c:0,games:{}};p.w+=w;p.l+=l;p.d+=draw;p.c+=c;
 const earned=3*w+draw+2*c;
 p.points=Math.min(100000,p.points+earned);p.games[game]=Math.min(10000,(p.games[game]||0)+w+draw+c);
 // Points already earned stay with the team; joining later does not transfer them.
 const team=Object.entries(state.evolution8?.teams||{}).find(([,t])=>t.ids.includes(id));
 if(team&&earned){const key=team[1].seasonId??=randomBytes(8).toString('hex');if(key&&/^[a-f0-9]{16}$/.test(key)){const row=d.teams[key]??={name:team[1].name,points:0};row.points=Math.min(100000,row.points+earned);}}
 const secret=state.players[id].secret8??={};
 const wins=Object.values(gameStats(state,id)).reduce((s,r)=>s+(r.w||0),0);
 const solved=Object.entries(gameStats(state,id)).filter(([k,r])=>allowed.has(k)&&(r.w||r.c)).length;
 if(wins>=5)secret.campeao=true;if(solved>=5)secret.polivalente=true;if(Object.keys(p.games).filter(k=>p.games[k]>0).length>=3)secret.explorador=true;
 changed=true;
 }
 return changed;
}
export function removeCompetitive8(state,id){if(state.competitive8?.players)delete state.competitive8.players[id];}
const labels={campeao:'Campeão oculto',polivalente:'Mestre de modalidades',explorador:'Explorador da temporada'};
export async function competitiveFeature({state,id,name,arg='',now=Date.now()}){
 const out=(text,changed=false)=>({text,changed}),p=state.players?.[id];if(!p)return out('Use :perfil.');
 // Read-only queries do not mutate the persisted season or player history.
 const old=state.competitive8,d=old?.month===month(now)?old:{month:month(now),players:{},teams:{},archive:old?.archive||[]};
 const me=d.players[id]||{points:0,w:0,l:0,d:0,c:0,games:{}};
 if(name==='segredos8'){const badges=Object.keys(labels).filter(k=>p.secret8?.[k]);return out('Conquistas secretas: '+badges.length+'/'+Object.keys(labels).length+'\n'+(badges.map(k=>labels[k]).join('\n')||'Nenhuma descoberta.')+'\nOs requisitos permanecem ocultos.');}
 if(name==='temporadacompetitiva'){const top=Object.values(d.players).sort((a,b)=>b.points-a.points).slice(0,10);return out('Temporada competitiva '+d.month+'\nSeus pontos: '+me.points+' • '+me.w+' V / '+me.d+' E / '+me.c+' concluídas\nRanking anônimo:\n'+(top.map((v,i)=>(i+1)+'º • '+v.points+' pts').join('\n')||'Sem resultados')+'\nVitória 3 • empate 1 • conclusão 2. Sem apostas.');}
 if(name==='rankequipe8'){const top=Object.values(d.teams).sort((a,b)=>b.points-a.points).slice(0,10);return out('Equipes Evolution • '+d.month+'\n'+(top.map((t,i)=>(i+1)+'º '+t.name+' • '+t.points+' pts').join('\n')||'Sem resultados.')+'\nPontos contam apenas enquanto integrante.');}
 if(name==='passaporte8'){const games=Object.entries(me.games).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,8);return out(await game7Visual({title:'PASSAPORTE EVOLUTION',sub:'Temporada '+d.month,command:':passaporte8',lines:['Pontos: '+me.points,'Vitórias: '+me.w+' • Empates: '+me.d,'Desafios concluídos: '+me.c,'Modalidades com resultados: '+(games.map(([k,v])=>k+' '+v).join(' | ')||'nenhuma'),'Conquistas secretas: '+Object.keys(labels).filter(k=>p.secret8?.[k]).length+'/3']},state.evolution8?.profiles?.[id]?.active||state.game7?.theme||'iris'));}
 return out(null);
}
