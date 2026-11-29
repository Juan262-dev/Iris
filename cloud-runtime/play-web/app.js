'use strict';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
let state=null,selected=null,busy=false,logged=false;
function info(s){$('message').textContent=s||'';}
function loginMode(v){logged=v;$('login').hidden=v;$('portal').hidden=!v;if(!v){state=null;selected=null;$('rooms').replaceChildren();$('table').hidden=true;}}
async function api(action,extra={}){const response=await fetch('/play/api',{method:'POST',headers:{'Content-Type':'application/json','X-Iris-Request':'1'},body:JSON.stringify({action,...extra}),credentials:'same-origin',cache:'no-store'});const data=await response.json();if(!response.ok){if(response.status===401)loginMode(false);throw Error(data.error||'Portal indisponível.');}return data;}
function button(text,fn,disabled=false){const b=el('button',text);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
function show(){if(!state||!logged)return;const rooms=state.rooms;$('rooms').replaceChildren();
 if(!rooms.length)$('rooms').append(el('p','Nenhuma sala. Crie uma partida.'));
 for(const r of rooms){const row=el('div',undefined,'room');row.append(el('span',(r.game==='velha'?'Jogo da velha':'Conecta 4')+' • '+r.key+' • '+(r.done?'encerrada':r.count+'/2')+(r.side?' • sua sala':'')));row.append(button('Ver',()=>{selected=r.key;show();}));if(!r.started&&!r.done&&!r.side)row.append(button('Entrar',()=>act('join',{room:r.key})));$('rooms').append(row);}
 const r=rooms.find(x=>x.key===selected);$('table').hidden=!r;if(!r)return;
 $('room-title').textContent=(r.game==='velha'?'Jogo da velha':'Conecta 4')+' • '+r.key;
 $('turn').textContent=r.done?r.result:!r.started?'Aguardando adversário':r.side===r.turn?'Sua vez':r.side?'Aguarde o adversário':'Espectador • vez do jogador '+r.turn;
 $('timer').textContent=r.deadline&&!r.done?'Prazo do turno: '+new Date(r.deadline).toLocaleTimeString('pt-BR'):'';
 $('status').textContent='Jogadas: '+r.version+' • '+(r.side?'Você: jogador '+r.side:'Somente observação');
 const board=$('board');board.className=r.game;board.replaceChildren();const your=r.started&&!r.done&&r.side===r.turn;
 r.board.forEach((v,i)=>{const col=i%7,move=r.game==='velha'?i+1:col+1,legal=your&&(r.game==='velha'?!v:!r.board[col]);const b=button(v?(r.game==='velha'?(v===1?'X':'O'):'●'):(r.game==='velha'?String(i+1):'·'),()=>act('move',{room:r.key,move,version:r.version}),!legal||busy);b.className='cell '+(v===1?'red':v===2?'blue':'empty');b.setAttribute('aria-label',r.game==='velha'?'Casa '+move:'Coluna '+move);board.append(b);});
}
async function act(action,extra={}){if(busy)return;busy=true;try{const result=await api(action,extra);if(action==='claim'){loginMode(true);state=await api('view');}else if(action==='logout'){loginMode(false);info('Sessão encerrada.');return;}else state=result;if(action==='create'||action==='join'){selected=state.rooms.find(r=>r.side&&!r.done)?.key||selected;}info(result.notice||'');show();}catch(e){info(e.message);if(logged&&action==='move'){try{state=await api('view');}catch{}}}finally{busy=false;show();}}
$('claim').addEventListener('submit',e=>{e.preventDefault();const code=$('code').value.trim().toLowerCase();$('code').value='';act('claim',{code});});
$('create').addEventListener('submit',e=>{e.preventDefault();act('create',{game:$('game').value,seconds:Number($('seconds').value),bot:$('bot').checked});});
$('refresh').addEventListener('click',()=>act('view'));$('logout').addEventListener('click',()=>act('logout'));
setInterval(()=>{if(logged&&!document.hidden&&!busy)act('view');},12000);
(async()=>{try{state=await api('view');loginMode(true);show();}catch{loginMode(false);}})();