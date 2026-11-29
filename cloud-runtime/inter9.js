import {randomBytes} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {victor} from './nexus9.js';
export const interNames=['inter9'];
const DAY=86400000, out=(text,changed=false)=>({text,changed});
const hex=()=>randomBytes(8).toString('hex');
const games={conecta4:'Conecta 4',velha:'Jogo da velha'};
const clean=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const alias=(c,g)=>'Grupo '+(c.groups.indexOf(g)+1);
const blank=k=>Array(k==='velha'?9:42).fill(0);
function nextBoard(k,b,n,side){const a=b.slice();if(!Number.isInteger(n)||n<1||n>(k==='velha'?9:7))return null;if(k==='velha'){if(a[n-1])return null;a[n-1]=side;}else{let i=35+n-1;while(i>=0&&a[i])i-=7;if(i<0)return null;a[i]=side;}return a;}
function pair(c,groups,now,attempt=0){return {key:hex(),groups:groups.slice(),b:blank(c.game),turn:0,attempt,winner:null,done:false,moves:0,deadline:now+c.seconds*1000};}
function round(c,groups,now){c.round++;c.matches=[];for(let i=0;i<groups.length;i+=2)c.matches.push(pair(c,groups.slice(i,i+2),now));}
function resolve(c,m,w,now){
 m.done=true;m.deadline=0;
 if(w===0){if(m.attempt>=2){c.phase='cancelled';c.reason='Três empates na mesma chave.';return;}c.matches[c.matches.indexOf(m)]=pair(c,m.groups.slice().reverse(),now,m.attempt+1);return;}
 m.winner=m.groups[w-1];
 if(c.matches.every(x=>x.done&&x.winner)){const winners=c.matches.map(x=>x.winner);if(winners.length===1){c.phase='done';c.champion=winners[0];c.expires=now+DAY;}else round(c,winners,now);}
}
function expire(c,now,authorized){
 if(c.expires<=now)return 'expired';
 if(!['lobby','playing'].includes(c.phase))return false;
 if(c.groups.some(k=>!authorized.has(k))){c.phase='cancelled';c.reason='Um grupo deixou de estar autorizado.';return true;}
 if(c.phase!=='playing')return false;
 let changed=false;const matches=c.matches.slice();for(const m of matches){if(c.phase==='playing'&&!m.done&&m.deadline<=now){resolve(c,m,2-m.turn,now);changed=true;}}return changed;
}
function summary(c){return 'Copa entre grupos • '+games[c.game]+' • '+c.phase+'\nCódigo '+c.code+' • '+c.groups.length+'/'+c.size+' grupos\nFase '+c.round+' • turno '+c.seconds+' s\n'+c.matches.map(m=>m.groups.map(g=>alias(c,g)).join(' × ')+' • '+m.key+(m.winner?' • '+alias(c,m.winner)+' venceu':'')).join('\n')+(c.champion?'\nCampeão: '+alias(c,c.champion):'')+(c.reason?'\n'+c.reason:'')+'\n:inter9 mesa CÓDIGO_DA_PARTIDA | :inter9 jogar CÓDIGO_DA_PARTIDA 1';}
async function image(c,m,group,theme){const cols=c.game==='velha'?3:7,rows=c.game==='velha'?3:6;return game7Visual({title:'COPA NEXUS • '+games[c.game].toUpperCase(),sub:m.done?'Partida encerrada':'Vez: '+alias(c,m.groups[m.turn]),command:':inter9',grid:{cols,rows,kind:c.game==='velha'?'cells':'discs',values:m.b.map((v,i)=>v?c.game==='velha'?(v===1?'X':'O'):String(v):c.game==='velha'?String(i+1):'')},lines:[m.groups.map(g=>alias(c,g)).join(' × '),'Sua equipe: '+alias(c,group),'Partida: '+m.key,m.done?(m.winner?alias(c,m.winner)+' venceu':'Empate'):':inter9 jogar '+m.key+' 1','Somente tabuleiro e placar; sem nomes ou mensagens entre grupos.']},theme);}
export async function interFeature({data,group,authorized,owner=false,registered=false,arg='',now=Date.now(),theme='iris'}){
 if(!authorized.has(group))return out('Grupo não autorizado.');
 arg=clean(arg);data.cups??={};let changed=false;
 const reply=(v,c=false)=>out(v,c||changed);
 for(const [k,c] of Object.entries(data.cups)){const status=expire(c,now,authorized);if(status==='expired'){delete data.cups[k];changed=true;}else if(status)changed=true;}
 const own=Object.values(data.cups).find(c=>['lobby','playing'].includes(c.phase)&&c.groups.includes(group));
 if(!arg||arg==='ajuda')return reply('Copa Nexus entre grupos autorizados. O responsável de cada grupo precisa aderir. Apenas movimentos e resultados anônimos são compartilhados.\n:inter9 novo conecta4 2 | velha 4 | conecta4 8 | conecta4 16\n:inter9 entrar CÓDIGO | iniciar CÓDIGO | ver CÓDIGO | sair CÓDIGO\n:inter9 mesa PARTIDA | jogar PARTIDA N\nSem mensagens entre grupos ou apostas. Consulte a mesa para atualizar.');
 const n=/^novo (conecta4|velha) (2|4|8|16)$/.exec(arg);
 if(n){if(!owner)return reply('Somente responsável do grupo pode criar.');if(own||Object.keys(data.cups).length>=8)return reply('Limite de copas ou inscrição ativa.');const k=hex();data.cups[k]={code:k,game:n[1],size:Number(n[2]),groups:[group],phase:'lobby',round:0,seconds:180,matches:[],expires:now+DAY};return reply(summary(data.cups[k])+'\nCompartilhe o código somente com responsáveis de grupos que desejam participar.',true);}
 const cmd=/^(entrar|iniciar|ver|sair|tempo|mesa|jogar) ([a-f0-9]{16})(?: (\d{1,3}))?$/.exec(arg);if(!cmd)return reply('Use :inter9 ajuda.');
 const [,action,key,num]=cmd;
 if(action==='mesa'||action==='jogar'){const c=Object.values(data.cups).find(c=>c.groups.includes(group)&&c.matches.some(m=>m.key===key));if(!c)return reply('Partida indisponível.');const m=c.matches.find(m=>m.key===key);if(action==='mesa')return reply(await image(c,m,group,theme));if(!registered||c.phase!=='playing'||m.done||m.groups[m.turn]!==group)return reply('Somente integrante registrado da equipe na vez pode jogar.');const b=nextBoard(c.game,m.b,Number(num),m.turn+1);if(!b)return reply('Jogada inválida.');m.b=b;m.moves++;const win=victor(b,c.game);if(win!==null){resolve(c,m,win,now);return reply(await image(c,m,group,theme),true);}m.turn=1-m.turn;m.deadline=now+c.seconds*1000;return reply(await image(c,m,group,theme),true);}
 const c=data.cups[key];if(!c)return reply('Copa indisponível.');
 if(action==='entrar'){if(!owner||own||c.phase!=='lobby'||c.groups.length>=c.size)return reply('Inscrição indisponível.');c.groups.push(group);return reply(summary(c),true);}
 if(!c.groups.includes(group))return reply('Copa indisponível.');
 if(action==='ver')return reply(summary(c));
 if(!owner)return reply('Somente responsável do grupo.');
 if(action==='sair'){if(c.phase==='lobby'&&c.groups[0]!==group){c.groups=c.groups.filter(g=>g!==group);}else if(['lobby','playing'].includes(c.phase)){c.phase='cancelled';c.reason='Uma equipe retirou a autorização.';}else return reply('Copa encerrada.');return reply('Participação encerrada.',true);}
 if(c.groups[0]!==group||c.phase!=='lobby')return reply('Somente criador antes do início.');
 if(action==='tempo'){if(![60,90,120,180,300,600].includes(Number(num)))return reply('Tempo: 60, 90, 120, 180, 300 ou 600.');c.seconds=Number(num);return reply(summary(c),true);}
 if(action==='iniciar'){if(c.groups.length!==c.size)return reply('Aguarde todas as equipes.');c.phase='playing';round(c,c.groups,now);return reply(summary(c),true);}
 return reply('Comando inválido.');
}
