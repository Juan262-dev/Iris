import {randomBytes} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {gameStats} from './profileCard.js';
import {invitation9} from './studio9.js';
export const community9Names=['comunidade9','evento9','calendario9','clube9','voto9','meta9','aniversario9','galeria9','feira9'];
const DAY=86400000, out=(text,changed=false)=>({text,changed}), code=()=>randomBytes(4).toString('hex');
const localDay=n=>new Date(n-3*3600000).toISOString().slice(0,10);
const clean=(v,max=60)=>{const s=String(v||'').replace(/[\p{Cc}\p{Cf}]/gu,' ').trim().replace(/\s+/g,' ');return s&&Array.from(s).length<=max?s:null;};
const db=s=>s.community9??={events:{},clubs:{},poll:null,goal:null,birthdays:{},albums:{},offers:{}};
const items=['estrela','lua','cometa','planeta','galaxia','aurora'];
const album=(d,id)=>d.albums[id]??={items:[],claimed:[]};
const fmt=n=>new Date(n-3*3600000).toISOString().slice(0,16).replace('T',' ')+' (Brasília)';
function parseDate(s,now){const relative=/^(hoje|amanh[aã]) (\d\d:\d\d)$/i.exec(s);if(relative)s=localDay(now+(relative[1].toLowerCase()==='hoje'?0:DAY))+' '+relative[2];if(!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s))return null;const n=Date.parse(s.replace(' ','T')+':00-03:00');return Number.isFinite(n)&&fmt(n).slice(0,16)===s?n:null;}
function prune(d,now){
 let change=false;
 for(const [k,e] of Object.entries(d.events))if(e.at+7*DAY<=now){delete d.events[k];change=true;}
 for(const [k,o] of Object.entries(d.offers))if(o.until<=now){delete d.offers[k];change=true;}
 if(d.poll&&!d.poll.closed&&d.poll.until<=now){d.poll.closed=true;change=true;}
 if(d.goal&&!d.goal.closed&&(d.goal.until<=now||d.goal.count>=d.goal.target)){d.goal.closed=true;change=true;}
 return change;
}
export function communityTick9(state,now=Date.now()){return state.community9?prune(state.community9,now):false;}
export function eventReminders9(state,now=Date.now()){
 const notices=[];for(const [k,e] of Object.entries(state.community9?.events||{})){
 if(e.reminders!==true)continue;const left=e.at-now;e.sent??={};
 if(left<=0&&left>=-120000&&!e.sent.start){e.sent.start=true;e.sent.before=true;notices.push('📅 Evento Nexus começando: '+e.title+' • '+fmt(e.at)+' • :evento9 ver '+k);}
 else if(left>0&&left<=1800000&&!e.sent.before){e.sent.before=true;notices.push('📅 Evento Nexus em até 30 minutos: '+e.title+' • '+fmt(e.at)+' • :evento9 ver '+k);}
 }return notices.slice(0,12);
}
export function removeCommunity9(state,id){
 const d=state.community9;if(!d)return;
 delete d.birthdays[id];delete d.albums[id];
 for(const e of Object.values(d.events))e.ids=e.ids.filter(k=>k!==id);
 for(const [k,c] of Object.entries(d.clubs)){c.ids=c.ids.filter(k=>k!==id);if(c.owner===id)c.owner=c.ids[0];if(!c.ids.length)delete d.clubs[k];}
 if(d.poll)delete d.poll.votes[id];
 if(d.goal?.last)delete d.goal.last[id];
 for(const [k,o] of Object.entries(d.offers))if(o.id===id)delete d.offers[k];
}
export async function communityFeature9({state,id,name,arg='',admin=false,now=Date.now()}){
 if(!community9Names.includes(name))return null;
 const d=db(state),pruned=prune(d,now),reply=(t,c=false)=>out(t,c||pruned),theme=state.game7?.theme||'iris';
 const visual=async(title,lines,sub='Comunidade Nexus')=>reply(await game7Visual({title,sub,command:':'+name,lines},theme));
 const raw=String(arg||'').trim(),parts=raw.split('|').map(x=>x.trim()),lower=raw.toLowerCase(),p=state.players?.[id];
 if(name==='comunidade9')return reply('NEXUS COMMUNITY\n:evento9 • :calendario9 • :clube9\n:voto9 • :meta9 • :aniversario9\n:galeria9 • :feira9\nParticipação voluntária; sem dinheiro real. Use cada comando sem argumento para ajuda.');
 if(name==='calendario9'||name==='evento9'){
  const events=Object.entries(d.events).sort((a,b)=>a[1].at-b[1].at).filter(([,e])=>e.at>=now);
  if(name==='calendario9'||!raw||lower==='lista')return visual('CALENDÁRIO NEXUS',events.slice(0,12).flatMap(([k,e])=>[e.title+' • '+k,fmt(e.at)+' • '+e.ids.length+' inscritos']).concat(':evento9 criar Título | AAAA-MM-DD HH:MM',':evento9 entrar CÓDIGO | sair CÓDIGO',':evento9 lembrete CÓDIGO on/off'));
  if(lower.startsWith('criar ')){
   if(!admin)return reply('Somente administradores podem criar eventos.');const t=clean(parts[0].slice(6),48),at=parseDate(parts[1]||'',now);
   if(parts.length!==2||!t||at===null)return reply('Formato inválido. Use :evento9 criar Título | hoje 18:00, amanhã 18:00 ou AAAA-MM-DD HH:MM. Horário de Brasília.');if(at<=now)return reply('O horário já passou. Escolha um horário futuro (Brasília).');if(at>now+90*DAY)return reply('Escolha uma data nos próximos 90 dias.');if(Object.keys(d.events).length>=12)return reply('Limite de 12 eventos. Cancele um evento antes de criar outro.');
   const k=code();d.events[k]={title:t,at,ids:[]};return reply('Evento '+k+' criado: '+t+' • '+fmt(at)+'. Inscrição voluntária: :evento9 entrar '+k,true);
  }
  const remind=/^lembrete ([a-f0-9]{8}) (on|off)$/.exec(lower);if(remind){const e=d.events[remind[1]];if(!admin||!e||e.at<=now)return reply('Somente administradores podem alterar lembretes de eventos futuros.');e.reminders=remind[2]==='on';return reply(e.reminders?'Lembretes do evento ativados no grupo.':'Lembretes desativados.',true);}
  const m=/^(entrar|sair|cancelar|ver) ([a-f0-9]{8})$/.exec(lower),e=m&&d.events[m[2]];if(!e)return reply('Evento indisponível.');
  if(m[1]==='cancelar'){if(!admin)return reply('Somente administradores.');delete d.events[m[2]];return reply('Evento cancelado.',true);}
  if(m[1]==='ver')return reply(e.title+' • '+fmt(e.at)+' • '+e.ids.length+' inscritos.');
  if(m[1]==='sair'){e.ids=e.ids.filter(k=>k!==id);return reply('Inscrição retirada.',true);}
  if(!p||e.at<=now||e.ids.length>=50||e.ids.includes(id))return reply('Inscrição indisponível. Use :perfil antes de participar.');
  e.ids.push(id);return reply('Inscrição registrada.',true);
 }
 if(name==='aniversario9'){
  if(lower==='off'){delete d.birthdays[id];return reply('Data removida.',true);}
  if(!p)return reply('Use :perfil.');
  if(!raw)return reply('Opcional: :aniversario9 on DD/MM (sem ano, sem nome). O comando de cadastro é visível no grupo; a data salva não aparece em lista pública. :aniversario9 cartao gera sua própria homenagem no dia. :aniversario9 off remove a data.');
  const m=/^on (\d\d)\/(\d\d)$/.exec(lower);
  if(m){const n=Date.parse('2000-'+m[2]+'-'+m[1]+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(5,10)!==m[2]+'-'+m[1])return reply('Data inválida.');d.birthdays[id]=m[2]+'-'+m[1];return reply('Preferência salva. Nenhum envio automático.',true);}
  if(lower==='cartao'){if(d.birthdays[id]!==localDay(now).slice(5))return reply('Cartão disponível na sua data cadastrada.');return reply(await invitation9('festa | Feliz aniversário! | Que seu dia seja especial | Muitas felicidades','cartao9'));}
  return reply('Use :aniversario9 on DD/MM | cartao | off.');
 }
 if(name==='voto9'){
  const poll=d.poll;
  if(lower.startsWith('novo ')){
   if(!admin)return reply('Somente administradores podem abrir votações.');if(poll&&!poll.closed)return reply('Já existe votação aberta.');
   const q=clean(parts[0].slice(5),64),opts=parts.slice(1).map(x=>clean(x,30));
   if(!q||opts.length<2||opts.length>5||opts.some(x=>!x)||new Set(opts.map(x=>x.toLowerCase())).size!==opts.length)return reply('Use :voto9 novo Pergunta | Opção A | Opção B (até 5).');
   d.poll={q,opts,votes:{},until:now+DAY,closed:false};return reply('Votação aberta por 24 horas. :voto9 votar 1 | resultado | retirar',true);
  }
  if(!poll)return reply('Use :voto9 novo Pergunta | Opção A | Opção B.');
  if(lower==='encerrar'){if(!admin)return reply('Somente administradores.');poll.closed=true;return reply('Votação encerrada.',true);}
  if(lower==='retirar'){if(poll.closed)return reply('Votação encerrada.');delete poll.votes[id];return reply('Voto retirado.',true);}
  const m=/^votar ([1-5])$/.exec(lower);if(m){const v=Number(m[1])-1;if(!p||poll.closed||v>=poll.opts.length)return reply('Votação indisponível.');if(!Object.hasOwn(poll.votes,id)&&Object.keys(poll.votes).length>=200)return reply('Limite de votos.');poll.votes[id]=v;return reply('Voto registrado. Você pode alterar enquanto estiver aberta.',true);}
  const votes=Object.values(poll.votes),n=votes.length;
  return visual('VOTAÇÃO NEXUS',[poll.q,...poll.opts.flatMap((v,i)=>{const k=votes.filter(x=>x===i).length;return [(i+1)+'. '+v+' • '+k+' voto(s)',(n?'█'.repeat(Math.round(k/n*12))+'░'.repeat(12-Math.round(k/n*12)):'░'.repeat(12))+' '+(n?Math.round(k/n*100):0)+'%'];}),n+' votos • '+(poll.closed?'encerrada':'aberta'),':voto9 votar N | retirar'],'Resultados agregados • comandos visíveis no grupo');
 }
 if(name==='clube9'){
  if(!raw||lower==='lista')return visual('CLUBES NEXUS',Object.entries(d.clubs).flatMap(([k,c])=>[c.title+' • '+k+' • '+c.ids.length+' membros',c.topic]).concat(':clube9 criar Nome | Interesse',':clube9 entrar CÓDIGO | sair CÓDIGO'));
  if(!p)return reply('Use :perfil.');
  if(lower.startsWith('criar ')){const t=clean(parts[0].slice(6),30),topic=clean(parts[1],65);
   if(parts.length!==2||!t||!topic||Object.keys(d.clubs).length>=8||Object.values(d.clubs).some(x=>x.owner===id))return reply('Limite de clubes ou formato inválido. :clube9 criar Nome | Interesse');
   const k=code();d.clubs[k]={title:t,topic,owner:id,ids:[id]};return reply('Clube criado: '+k+' • '+t,true);
  }
  const m=/^(entrar|sair|apagar) ([a-f0-9]{8})$/.exec(lower),c=m&&d.clubs[m[2]];if(!c)return reply('Clube indisponível.');
  if(m[1]==='apagar'){if(!admin&&c.owner!==id)return reply('Somente criador ou administrador.');delete d.clubs[m[2]];return reply('Clube removido.',true);}
  if(m[1]==='sair'){c.ids=c.ids.filter(k=>k!==id);if(c.owner===id)c.owner=c.ids[0];if(!c.ids.length)delete d.clubs[m[2]];return reply('Você saiu do clube.',true);}
  if(c.ids.includes(id)||c.ids.length>=30||Object.values(d.clubs).filter(x=>x.ids.includes(id)).length>=3)return reply('Limite de clubes ou inscrição existente.');
  c.ids.push(id);return reply('Inscrição voluntária registrada.',true);
 }
 if(name==='meta9'){
  if(lower.startsWith('nova ')){if(!admin)return reply('Somente administradores.');if(d.goal&&!d.goal.closed)return reply('Já existe meta ativa.');const t=clean(parts[0].slice(5),48),target=Number(parts[1]);if(parts.length!==2||!t||!Number.isInteger(target)||target<2||target>100)return reply('Use :meta9 nova Nome | número de contribuições (2–100).');d.goal={title:t,target,count:0,last:{},until:now+7*DAY,closed:false};return reply('Meta de sete dias criada. :meta9 contribuir',true);}
  const g=d.goal;if(!g)return reply('Use :meta9 nova Nome | 10.');
  if(lower==='contribuir'){if(!p||g.closed||g.last[id]===localDay(now)||Object.keys(g.last).length>=200&&!Object.hasOwn(g.last,id))return reply('Meta encerrada, limite diário ou perfil ausente.');g.last[id]=localDay(now);g.count++;if(g.count>=g.target)g.closed=true;return reply(g.title+' • '+g.count+'/'+g.target+(g.closed?' • meta alcançada!':''),true);}
  if(lower==='encerrar'){if(!admin)return reply('Somente administradores.');g.closed=true;return reply('Meta encerrada.',true);}
  const k=Math.round(g.count/g.target*16);return visual('META COOPERATIVA',[g.title,'█'.repeat(k)+'░'.repeat(16-k),g.count+'/'+g.target+' contribuições',g.closed?'Encerrada':'Uma contribuição voluntária por dia',':meta9 contribuir']);
 }
 if(!p)return reply('Use :perfil.');
 const owned=d.albums[id]?.items||[],stats=gameStats(state,id),total=Object.values(stats).reduce((n,s)=>n+(s.w||0)+(s.c||0),0);
 if(name==='galeria9'){
  if(lower==='resgatar'){
   const a=album(d,id),unlocks=[1,3,5,10,20,40];let n=0;
   for(let i=0;i<items.length;i++)if(total>=unlocks[i]&&!a.claimed.includes(items[i])){a.claimed.push(items[i]);a.items.push(items[i]);n++;}
   return reply(n?'Novos colecionáveis: '+n+'. :galeria9':'Nenhuma nova conquista para resgatar.',n>0);
  }
  return visual('GALERIA NEXUS',['Vitórias e conclusões: '+total,'Colecionáveis: '+owned.length+'/6',...items.map((v,i)=>(owned.includes(v)?'◆ ':'◇ ')+v+' • '+[1,3,5,10,20,40][i]+' resultados'),':galeria9 resgatar • :feira9']);
 }
 if(name==='feira9'){
  if(!raw||lower==='lista')return visual('FEIRA DE COLECIONÁVEIS',Object.entries(d.offers).slice(0,10).map(([k,o])=>k+' • '+o.give+' por '+o.want).concat(':feira9 oferecer estrela lua',':feira9 aceitar CÓDIGO | cancelar CÓDIGO','Somente troca de itens virtuais; sem dinheiro ou apostas.'));
  const m=/^oferecer ([a-z]+) ([a-z]+)$/.exec(lower);
  if(m){if(!items.includes(m[1])||!items.includes(m[2])||m[1]===m[2]||!owned.includes(m[1])||owned.includes(m[2])||Object.values(d.offers).some(o=>o.id===id)||Object.keys(d.offers).length>=20)return reply('Oferta inválida, item ausente ou limite atingido.');const k=code();d.offers[k]={id,give:m[1],want:m[2],until:now+DAY};return reply('Oferta '+k+' criada por 24 horas. Troca sem dinheiro real.',true);}
  const c=/^(aceitar|cancelar) ([a-f0-9]{8})$/.exec(lower),o=c&&d.offers[c[2]];if(!o)return reply('Oferta indisponível.');
  if(c[1]==='cancelar'){if(o.id!==id)return reply('Somente quem ofereceu.');delete d.offers[c[2]];return reply('Oferta cancelada.',true);}
  const other=d.albums[o.id];if(o.id===id||!state.players[o.id]||!other?.items.includes(o.give)||other.items.includes(o.want)||!owned.includes(o.want)||owned.includes(o.give))return reply('Troca indisponível. Nenhum item alterado.');
  const mine=album(d,id);mine.items=mine.items.filter(x=>x!==o.want).concat(o.give);other.items=other.items.filter(x=>x!==o.give).concat(o.want);delete d.offers[c[2]];
  return reply('Troca concluída, sem moedas ou dinheiro.',true);
 }
 return reply(null);
}
