import {unoRoute} from './unoVisual.js';
export const privateGames8=new Set(['uno','unobot','domino','naval','rummimulti']);
export function privateMove(name,raw){
 if(typeof raw!=='string'||raw.length>500)return null;
 let a=raw.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/\s+/g,' ');
 if(name==='uno'||name==='unobot'){
 if(a==='c'||a==='comprar')return 'comprar';
 if(a==='gritar'&&name==='uno')return a;
 if(/^(?:pos )?[1-9]\d?(?: (vermelho|amarelo|verde|azul))?$/.test(a))return a.startsWith('pos ')?a:'pos '+a;
 }
 if(name==='domino'&&/^(?:[1-9]|1[0-9]|2[0-8])(?: ?[ed])?$|^[cp]$|^(comprar|passar)$/.test(a))return a;
 if(name==='naval'&&/^[a-f][1-6]$/.test(a))return a;
 if(name==='rummimulti'&&/^(?:jogar|reorganizar) [0-9 /]+$|^(c|p|comprar|passar)$/.test(a))return a;
 return null;
}
export function privateQuotes8({clock=Date.now,limit=240,ttl=300000}={}){
 const byId=new Map(),byScope=new Map();
 function drop(key){const r=byId.get(key);if(!r)return;byId.delete(key);if(byScope.get(r.scope)===key)byScope.delete(r.scope);}
 function prune(){for(const [key,r] of byId)if(r.expires<=clock())drop(key);}
 return {
 bind({jid,recipient,messageId,name,actor,owner}){
 prune();const route=unoRoute(recipient);if(!jid?.endsWith('@g.us')||!route||!actor||typeof messageId!=='string'||!messageId||messageId.length>200||!privateGames8.has(name))return false;
 const scope=jid+'|'+route+'|'+name,key=route+'|'+messageId;drop(byScope.get(scope));
 while(byId.size>=limit)drop(byId.keys().next().value);
 byId.set(key,{jid,recipient:route,name,actor,owner:owner===true,scope,key,expires:clock()+ttl});byScope.set(scope,key);return true;
 },
 resolve(msg,selfRoutes=[]){
 prune();const route=unoRoute(msg?.key?.remoteJid),owner=msg?.key?.fromMe===true,v=msg?.message?.extendedTextMessage,stanza=v?.contextInfo?.stanzaId;
 if(!route||typeof stanza!=='string'||!v)return null;
 // Owner self-chat can use a verified alternate LID/phone alias.
 const routes=owner&&selfRoutes.includes(route)?[route,...selfRoutes.filter(x=>x!==route)]:[route];
 for(const r of routes){const ticket=byId.get(r+'|'+stanza);if(!ticket||ticket.owner!==owner)continue;
 if(owner&&!selfRoutes.includes(ticket.recipient))continue;
 const arg=privateMove(ticket.name,v.text);if(arg)return {...ticket,arg};}
 return null;
 },
 consume(ticket){drop(ticket?.key);},
 revoke(jid,name=null,route=null){for(const [key,r] of byId)if(r.jid===jid&&(!name||r.name===name)&&(!route||r.recipient===route))drop(key);}
 };
}
