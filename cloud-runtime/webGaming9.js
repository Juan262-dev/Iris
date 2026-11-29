import {publicCup10} from './championship10.js';
import {randomBytes,createHash} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex');
const valid=(s,n)=>typeof s==='string'&&s.length===n&&/^[a-f0-9]+$/.test(s);
export function webSessions9({clock=Date.now}={}){
 const tickets=new Map(),sessions=new Map();
 function prune(){const n=clock();for(const map of [tickets,sessions])for(const [k,v] of map)if(v.until<=n)map.delete(k);}
 function revoke(jid,actor){for(const map of [tickets,sessions])for(const [k,v] of map)if(v.jid===jid&&(!actor||v.actor===actor))map.delete(k);}
 return {
 issue(identity){prune();revoke(identity.jid,identity.actor);if(tickets.size>=120)return null;const code=randomBytes(12).toString('hex');tickets.set(digest(code),{...identity,until:clock()+180000});return code;},
 claim(code){prune();if(!valid(code,24)||sessions.size>=120)return null;const k=digest(code),v=tickets.get(k);if(!v)return null;tickets.delete(k);const token=randomBytes(32).toString('hex');sessions.set(digest(token),{...v,until:clock()+1800000});return token;},
 get(token){prune();if(!valid(token,64))return null;return sessions.get(digest(token))||null;},
 logout(token){if(valid(token,64))sessions.delete(digest(token));},revoke
 };
}
export function webView9(state,id,now=Date.now()){
 const d=state.nexus9,rooms=Object.values(d?.rooms||{}).filter(r=>r.expires>now).slice(0,48).map(r=>({key:r.key,game:r.k,board:r.b.slice(),side:r.coop?(r.coop.includes(id)?1:0):r.ids.indexOf(id)+1,turn:r.turn+1,canPlay:!!(r.started&&!r.done&&(r.coop?r.turn===0&&r.coop[r.coopTurn]===id:r.ids[r.turn]===id)),coop:!!r.coop,host:r.coop?.[0]===id,coopTurn:r.coop?(r.coopTurn||0)+1:null,level:r.level||5,started:r.started,done:r.done,result:r.result||'',seconds:r.seconds,deadline:r.deadline,version:r.moves.length,count:r.coop?r.coop.length:r.ids.length,ranked:r.ranked===true,bot:!!r.coop||r.ids.includes('iris-nexus')}));
 const replays=(d?.replays||[]).slice(-40).reverse().map(r=>({key:r.key,game:r.k,result:r.result||'',moves:r.moves.map(m=>({m:m.m,side:m.side}))}));
 const badges=Object.keys(state.players?.[id]?.quantumBadges||{}).filter(k=>['expert','cooperative'].includes(k)&&state.players[id].quantumBadges[k]===true);
 return {rooms,replays,badges,championship:publicCup10(d?.cup),theme:state.game7?.theme||'iris',now};
}
export function webCommand9(input){
 if(input?.action==='create'&&['velha','conecta4'].includes(input.game)&&[0,30,60,90,120,180].includes(input.seconds)&&typeof input.bot==='boolean'&&(input.coop===undefined||typeof input.coop==='boolean')&&(input.level===undefined||[1,2,3,4,5].includes(input.level))){const mode=input.coop?'coop':input.bot?'bot':'novo';return mode+' '+input.game+' '+input.seconds+(mode!=='novo'?' nivel '+(input.level||5):'');}
 if(input?.action==='join'&&valid(input.room,10))return 'entrar '+input.room;
 if(input?.action==='start'&&valid(input.room,10))return 'iniciar '+input.room;
 if(input?.action==='resign'&&valid(input.room,10)&&input.confirm===true)return 'desistir '+input.room;
 if(input?.action==='move'&&valid(input.room,10)&&Number.isInteger(input.move)&&input.move>=1&&input.move<=9&&Number.isInteger(input.version)&&input.version>=0&&input.version<=42)return 'jogar '+input.room+' '+input.move;
 return null;
}
