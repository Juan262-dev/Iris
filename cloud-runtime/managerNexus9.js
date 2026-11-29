import {randomBytes} from 'node:crypto';
import {proConfig,proGroup,validatePro} from './managerPro8.js';
import {gameStats} from './profileCard.js';
import {communityFeature9} from './community9.js';
const out=(status,value,changed=false)=>({status,value,changed});
const listEvents=(s,now)=>Object.entries(s.community9?.events||{}).filter(([,v])=>v.at>now).sort((a,b)=>a[1].at-b[1].at).slice(0,12).map(([key,e])=>({key,title:e.title,at:e.at,count:e.ids.length}));
const stamp=n=>new Date(n).toISOString();
const history=s=>s.managerNexus9?.versions||[];
function remember(s,config,now){const p=s.managerNexus9??={versions:[]};p.versions??=[];p.versions.unshift({key:randomBytes(8).toString('hex'),at:stamp(now),config});p.versions=p.versions.slice(0,8);}
export function aggregate9(s){
 const players=Object.keys(s.players||{}),games={};
 for(const id of players)for(const [k,v] of Object.entries(gameStats(s,id))){const row=games[k]??={wins:0,draws:0,completed:0};row.wins+=v.w||0;row.draws+=v.d||0;row.completed+=v.c||0;}
 return {profiles:players.length,activeRooms:Object.values(s.nexus9?.rooms||{}).filter(r=>!r.done).length,archivedReplays:s.nexus9?.replays?.length||0,clubs:Object.keys(s.community9?.clubs||{}).length,games:Object.entries(games).map(([name,v])=>({name,...v,total:v.wins+v.draws+v.completed})).filter(v=>v.total>0).sort((a,b)=>b.total-a.total).slice(0,10)};
}
export async function managerNexus9(state,input,now=Date.now()){
 const action=input.action,base=()=>proGroup(state,{action:'get'},now).value;
 const summary=()=>({...base(),versions:history(state).map(v=>({key:v.key,at:v.at,title:v.config.menu.title})),archiveAt:state.managerNexus9?.archive?.at||null,events:listEvents(state,now),stats:aggregate9(state)});
 if(action==='get')return out(200,summary());
 if(action==='event-create'||action==='event-cancel'){
  let arg;if(action==='event-create'){if(typeof input.title!=='string'||input.title.includes('|')||typeof input.date!=='string'||!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(input.date))return out(400,{error:'Título ou data inválidos.'});arg='criar '+input.title+' | '+input.date;}
  else{if(input.confirm!==true||!/^[a-f0-9]{8}$/.test(input.event||''))return out(400,{error:'Confirme o cancelamento.'});arg='cancelar '+input.event;}
  const before=new Set(Object.keys(state.community9?.events||{}));const r=await communityFeature9({state,id:'manager',name:'evento9',arg,admin:true,now});
  const applied=action==='event-create'?Object.keys(state.community9?.events||{}).some(k=>!before.has(k)):before.has(input.event)&&!Object.hasOwn(state.community9?.events||{},input.event)&&r.text==='Evento cancelado.';
  return out(applied?200:400,applied?{...summary(),notice:r.text}:{error:r.text},r.changed);
 }
 if(!['save','backup','restore','version-restore','archive-create','archive-delete','archive-restore'].includes(action))return out(400,{error:'Ação inválida.'});
 if(input.revision!==base().revision)return out(409,{error:'Configuração mudou. Atualize antes de salvar.'});
 if(action==='archive-create'){
  if(input.confirm!==true)return out(400,{error:'Confirme a cópia administrativa.'});
  const p=state.managerNexus9??={versions:[]};p.archive={at:stamp(now),config:proConfig(state),events:listEvents(state,now).map(({key,title,at})=>({key,title,at}))};return out(200,summary(),true);
 }
 if(action==='archive-delete'){if(input.confirm!==true)return out(400,{error:'Confirme a exclusão.'});if(state.managerNexus9)delete state.managerNexus9.archive;return out(200,summary(),true);}
 let config=null;
 if(action==='version-restore'){if(input.confirm!==true||typeof input.version!=='string')return out(400,{error:'Confirme a versão.'});config=validatePro(history(state).find(v=>v.key===input.version)?.config);}
 if(action==='archive-restore'){if(input.confirm!==true)return out(400,{error:'Confirme a recuperação.'});config=validatePro(state.managerNexus9?.archive?.config);}
 if(['archive-restore','version-restore'].includes(action)&&!config)return out(400,{error:'Cópia indisponível.'});
 const previous=proConfig(state),r=proGroup(state,config?{action:'save',config,revision:input.revision}:input,now);
 if(r.status!==200)return r;
 if(r.changed&&['save','restore','version-restore','archive-restore'].includes(action))remember(state,previous,now);
 // Restore only missing future event definitions, never old participant registrations.
 if(action==='archive-restore'&&input.restoreEvents===true){
 const d=state.community9??={events:{},clubs:{},poll:null,goal:null,birthdays:{},albums:{},offers:{}};
 for(const e of state.managerNexus9.archive.events||[]){if(Object.keys(d.events).length>=12)break;if(!d.events[e.key]&&e.at>now&&e.at<=now+90*86400000&&/^[a-f0-9]{8}$/.test(e.key)&&typeof e.title==='string'&&e.title.length<=96)d.events[e.key]={title:e.title,at:e.at,ids:[]};}
 }
 return out(200,summary(),r.changed);
}
