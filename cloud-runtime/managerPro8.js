import {createHash,createHmac,randomBytes} from 'node:crypto';
import {groupConfig,groupThemes,categories4} from './community4.js';
import {game7Visual} from './gameVisual.js';
const categories=['geral','jogos','midia','economia','diversao','admin'],themes=['iris','neon','madeira','oceano','amoled'],roles=['todos','admin','responsavel'];
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const title=v=>typeof v==='string'&&/^[\p{L}\p{M}\p{N} .!?_-]{1,32}$/u.test(v.trim())?v.trim():null;
const refKey=randomBytes(32);
export const groupRef8=jid=>createHmac('sha256',refKey).update(String(jid)).digest('hex').slice(0,24);
export function proConfig(state){
 const c=state.config4||{},m=state.managerPro8?.menu||{};
 return {theme:Object.hasOwn(groupThemes,c.theme)?c.theme:'iris',gameTheme:themes.includes(state.game7?.theme)?state.game7.theme:'iris',spam:c.spam==='rigoroso'?'rigoroso':'normal',roles:Object.fromEntries(categories4.map(k=>[k,roles.includes(c.roles?.[k])?c.roles[k]:'todos'])),menu:{title:title(m.title)||'Íris Cloud Evolution',order:Array.isArray(m.order)&&m.order.length===categories.length&&new Set(m.order).size===categories.length&&m.order.every(k=>categories.includes(k))?m.order.slice():categories.slice()},auto:state.managerPro8?.auto===true};
}
export function validatePro(v){
 if(!plain(v)||!Object.hasOwn(groupThemes,v.theme)||!themes.includes(v.gameTheme)||!['normal','rigoroso'].includes(v.spam)||typeof v.auto!=='boolean'||!plain(v.roles)||Object.keys(v.roles).length!==categories4.length||!categories4.every(k=>roles.includes(v.roles[k]))||!plain(v.menu)||!title(v.menu.title)||!Array.isArray(v.menu.order)||v.menu.order.length!==categories.length||new Set(v.menu.order).size!==categories.length||!v.menu.order.every(k=>categories.includes(k)))return null;
 return {theme:v.theme,gameTheme:v.gameTheme,spam:v.spam,roles:Object.fromEntries(categories4.map(k=>[k,v.roles[k]])),menu:{title:title(v.menu.title),order:v.menu.order.slice()},auto:v.auto};
}
const stamp=now=>new Date(now).toISOString();
const rev=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0,24);
function history(state){return state.managerPro8??={};}
function setConfig(state,v){
 const c=groupConfig(state);c.theme=v.theme;c.spam=v.spam;c.roles={...c.roles,...v.roles};
 state.game7??={matches:{},rematches:{},history:{},theme:'iris'};state.game7.theme=v.gameTheme;
 const p=history(state);p.menu=v.menu;p.auto=v.auto;
}
function backup(state,now){const p=history(state);p.backup={at:stamp(now),config:proConfig(state)};}
export function proDaily(state,now=Date.now()){
 if(state.managerPro8?.auto!==true)return false;
 const p=state.managerPro8;
 if(p.backup?.at?.slice(0,10)===stamp(now).slice(0,10))return false;
 backup(state,now);return true;
}
export function proGroup(state,input={},now=Date.now()){
 const config=proConfig(state),p=state.managerPro8||{},summary=()=>({config:proConfig(state),revision:rev({config:proConfig(state),backupAt:state.managerPro8?.backup?.at||null}),backupAt:state.managerPro8?.backup?.at||null});
 if(input.action==='get')return {status:200,value:summary(),changed:false};
 if(!['save','backup','restore'].includes(input.action))return {status:400,value:{error:'Ação inválida.'},changed:false};
 if(input.revision!==rev({config,backupAt:p.backup?.at||null}))return {status:409,value:{error:'Configuração mudou. Atualize antes de salvar.'},changed:false};
 if(input.action==='backup'){backup(state,now);return {status:200,value:summary(),changed:true};}
 if(input.action==='restore'){
 const v=validatePro(p.backup?.config);if(input.confirm!==true||!v)return {status:400,value:{error:'Confirme a restauração de uma cópia válida.'},changed:false};
 backup(state,now);setConfig(state,v);return {status:200,value:summary(),changed:true};
 }
 const v=validatePro(input.config);if(!v)return {status:400,value:{error:'Configuração inválida.'},changed:false};
 backup(state,now);setConfig(state,v);return {status:200,value:summary(),changed:true};
}
export async function proMenu(state){
 if(!state.managerPro8?.menu)return null;
 const m=proConfig(state).menu,labels={geral:'GERAL',jogos:'JOGOS',midia:'ESTÚDIO',economia:'ECONOMIA',diversao:'DIVERSÃO',admin:'ADMINISTRAÇÃO'};
 return game7Visual({title:m.title,sub:'Menu do grupo • Íris 8.0',command:':menu',lines:m.order.map(k=>labels[k]+' — :menu '+k).concat(':jogos • :evolution • :studio8 • :menutexto')},proConfig(state).gameTheme);
}
