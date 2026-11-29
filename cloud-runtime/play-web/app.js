'use strict';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
let state=null,selected=null,busy=false,logged=false,replayKey=null,replayStep=0,lastBoard=null,replayTimer=null;
function info(s){$('message').textContent=s||'';}
function loginMode(v){logged=v;$('login').hidden=v;$('portal').hidden=!v;if(!v){stopReplay();state=null;selected=null;replayKey=null;replayStep=0;lastBoard=null;$('rooms').replaceChildren();$('replays').replaceChildren();$('cup10').replaceChildren();$('table').hidden=true;$('replay-view').hidden=true;}}
async function api(action,extra={}){const response=await fetch('/play/api',{method:'POST',headers:{'Content-Type':'application/json','X-Iris-Request':'1'},body:JSON.stringify({action,...extra}),credentials:'same-origin',cache:'no-store'});const data=await response.json();if(!response.ok){if(response.status===401)loginMode(false);throw Error(data.error||'Portal indisponível.');}return data;}
function button(text,fn,disabled=false){const b=el('button',text);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
function show(){if(!state||!logged)return;const rooms=state.rooms;$('rooms').replaceChildren();renderReplays();renderLegacy();renderCup10();$('quantum-badges').textContent='Conquistas Quantum: '+((state.badges||[]).map(k=>k==='expert'?'Especialista':'Equipe vitoriosa').join(' • ')||'Nenhuma desbloqueada');
 if(!rooms.length)$('rooms').append(el('p','Nenhuma sala. Crie uma partida.'));
 for(const r of rooms){const row=el('div',undefined,'room');row.append(el('span',(r.game==='velha'?'Jogo da velha':'Conecta 4')+' • '+r.key+' • '+(r.done?'encerrada':r.count+(r.coop?'/4 coop':'/2'))+(r.side?' • sua sala':'')));row.append(button('Ver',()=>{selected=r.key;show();}));if(!r.started&&!r.done&&!r.side&&r.count<(r.coop?4:2))row.append(button('Entrar',()=>act('join',{room:r.key})));$('rooms').append(row);}
 const r=rooms.find(x=>x.key===selected);$('table').hidden=!r;$('resign').hidden=!r||!r.started||r.done||!r.side||r.coop&&!r.host;$('coop-start').hidden=!r||!r.coop||!r.host||r.started||r.done||r.count<2;if(!r)return;
 $('room-title').textContent=(r.game==='velha'?'Jogo da velha':'Conecta 4')+' • '+r.key;
 $('turn').textContent=r.done?r.result:!r.started?'Aguardando adversário':r.canPlay?'Sua vez':r.side?'Aguarde o adversário':'Espectador • vez do jogador '+r.turn;
 $('timer').textContent=r.deadline&&!r.done?'Prazo do turno: '+new Date(r.deadline).toLocaleTimeString('pt-BR'):'';
 $('status').textContent='Jogadas: '+r.version+' • '+(r.side?'Você: jogador '+r.side:'Somente observação');
 const board=$('board');board.className=r.game;board.replaceChildren();const your=r.canPlay;
 r.board.forEach((v,i)=>{const col=i%7,move=r.game==='velha'?i+1:col+1,legal=your&&(r.game==='velha'?!v:!r.board[col]);const b=button(v?(r.game==='velha'?(v===1?'X':'O'):'●'):(r.game==='velha'?String(i+1):'·'),()=>act('move',{room:r.key,move,version:r.version}),!legal||busy);b.className='cell '+(v===1?'red':v===2?'blue':'empty')+(lastBoard?.key===r.key&&v&&lastBoard.b[i]!==v?' just-played':'');b.setAttribute('aria-label',r.game==='velha'?'Casa '+move:'Coluna '+move);board.append(b);});lastBoard={key:r.key,b:r.board.slice()};
}
async function act(action,extra={}){if(busy)return;busy=true;try{const result=await api(action,extra);if(action==='claim'){loginMode(true);state=await api('view');}else if(action==='logout'){loginMode(false);info('Sessão encerrada.');return;}else state=result;if(action==='create'||action==='join'){selected=state.rooms.find(r=>r.side&&!r.done)?.key||selected;}info(result.notice||'');}catch(e){info(e.message);if(logged&&['move','legacy'].includes(action)){try{state=await api('view');}catch{}}}finally{busy=false;show();}}
$('claim').addEventListener('submit',e=>{e.preventDefault();const code=$('code').value.trim().toLowerCase();$('code').value='';act('claim',{code});});
$('create').addEventListener('submit',e=>{e.preventDefault();act('create',{game:$('game').value,seconds:Number($('seconds').value),bot:$('bot').checked,coop:$('coop').checked,level:Number($('difficulty').value)});});
$('coop-start').addEventListener('click',()=>{if(selected)act('start',{room:selected});});
$('resign').addEventListener('click',()=>{const r=state?.rooms.find(x=>x.key===selected);if(r&&r.side&&!r.done&&confirm('Desistir? O adversário receberá a vitória.'))act('resign',{room:r.key,confirm:true});});
$('refresh').addEventListener('click',()=>act('view'));$('logout').addEventListener('click',()=>act('logout'));
setInterval(()=>{if(logged&&!document.hidden&&!busy)act('view');},12000);
(async()=>{try{state=await api('view');loginMode(true);show();}catch{loginMode(false);}})();
function renderReplays(){
 const list=$('replays');list.replaceChildren();
 for(const r of (state?.replays||[])){const row=el('div',undefined,'room');row.append(el('span',(r.game==='velha'?'Jogo da velha':'Conecta 4')+' • '+r.moves.length+' jogadas • '+r.key),button('Rever',()=>{stopReplay();replayKey=r.key;replayStep=0;drawReplay();}));list.append(row);}
 if(!list.children.length)list.append(el('p','Nenhum replay arquivado.'));
 drawReplay();
}
function drawReplay(){
 const r=(state?.replays||[]).find(x=>x.key===replayKey);$('replay-view').hidden=!r;if(!r)return;
 replayStep=Math.max(0,Math.min(r.moves.length,replayStep));
 const b=Array(r.game==='velha'?9:42).fill(0);
 for(const m of r.moves.slice(0,replayStep)){if(r.game==='velha')b[m.m]=m.side;else{for(let i=35+m.m;i>=0;i-=7){if(!b[i]){b[i]=m.side;break;}}}}
 $('replay-title').textContent=(r.game==='velha'?'Jogo da velha':'Conecta 4')+' • '+r.key;$('replay-result').textContent=r.result;
 $('replay-number').textContent=replayStep+'/'+r.moves.length;$('replay-step').max=r.moves.length;$('replay-step').value=replayStep;
 $('replay-prev').disabled=replayStep===0;$('replay-next').disabled=replayStep===r.moves.length;
 const board=$('replay-board');board.className=r.game;board.replaceChildren();for(const v of b){const cell=el('div',v?(r.game==='velha'?(v===1?'X':'O'):'●'):'·','cell replay-cell '+(v===1?'red':v===2?'blue':'empty'));board.append(cell);}
}
$('replay-step').addEventListener('input',()=>{replayStep=Number($('replay-step').value);drawReplay();});
$('replay-prev').addEventListener('click',()=>{replayStep--;drawReplay();});
$('replay-next').addEventListener('click',()=>{replayStep++;drawReplay();});
$('replay-close').addEventListener('click',()=>{stopReplay();replayKey=null;drawReplay();});
function stopReplay(){if(replayTimer)clearInterval(replayTimer);replayTimer=null;$('replay-auto').textContent='Reproduzir';}
$('replay-auto').addEventListener('click',()=>{if(replayTimer){stopReplay();return;}const r=(state?.replays||[]).find(x=>x.key===replayKey);if(!r||!r.moves.length)return;if(replayStep>=r.moves.length)replayStep=0;drawReplay();$('replay-auto').textContent='Pausar';replayTimer=setInterval(()=>{const current=(state?.replays||[]).find(x=>x.key===replayKey);if(!logged||document.hidden||!current||replayStep>=current.moves.length){stopReplay();return;}replayStep++;drawReplay();},800);});

const chessPieces={wp:'♙',wn:'♘',wb:'♗',wr:'♖',wq:'♕',wk:'♔',bp:'♟',bn:'♞',bb:'♝',br:'♜',bq:'♛',bk:'♚'};
let chessFrom=null;
function renderLegacy(){
 const name=$('legacy-game').value,g=state?.legacy?.[name],board=$('legacy-board'),hand=$('legacy-hand'),form=$('legacy-form');
 board.replaceChildren();hand.replaceChildren();board.className='';form.hidden=!g?.active||!g.member||!g.started;
 $('legacy-status').textContent=!g?.active?'Nenhuma mesa ativa ou jogo indisponível. Inicie pelo WhatsApp.':!g.started?'Aguardando início pelo WhatsApp.':name==='xadrez'?'Vez: '+(g.turn==='w'?'brancas':'pretas')+(g.check?' • xeque':''):'Vez do jogador '+g.turn+' • peças/cartas: '+g.counts.join(' / ');
 const arg=$('legacy-arg');
 arg.placeholder=name==='uno'?'pos 1 azul ou comprar':name==='domino'?'2 e ou comprar':'e2e4 (promoção e7e8q)';
 if(!g?.started)return;
 if(name==='xadrez'){board.className='chess-grid';g.board.forEach((v,i)=>{const sq='abcdefgh'[i%8]+(8-Math.floor(i/8));const btn=button(chessPieces[v]||'·',()=>{if(!chessFrom){chessFrom=sq;arg.value=sq;}else{arg.value=chessFrom+sq;chessFrom=null;}},!g.member||g.side!==g.turn);btn.className='chess-cell '+((Math.floor(i/8)+i%8)%2?'dark':'light');btn.setAttribute('aria-label',sq+' '+(chessPieces[v]||'vazia'));board.append(btn);});}
 else{board.append(el('p',name==='uno'?'Carta da mesa: '+g.top+' • cor '+g.color:'Mesa: '+g.chain.map(t=>'['+t.join('–')+']').join(' ')));
 for(const c of g.hand||[]){const btn=button(c.slot+' · '+c.card,()=>{arg.value=name==='uno'?'pos '+c.slot:String(c.slot);},!g.member);hand.append(btn);}
 }
}
$('legacy-game').addEventListener('change',()=>{chessFrom=null;$('legacy-arg').value='';renderLegacy();});
$('legacy-form').addEventListener('submit',e=>{e.preventDefault();const game=$('legacy-game').value,g=state?.legacy?.[game];if(g?.member)act('legacy',{game,arg:$('legacy-arg').value.trim(),version:g.version});});

function renderCup10(){
 const target=$('cup10'),cup=state?.championship;target.replaceChildren();
 if(!cup){target.append(el('p','Nenhum campeonato com fase de grupos.'));return;}
 const phase={lobby:'Inscrições',playing:'Em andamento',done:'Concluído',cancelled:'Cancelado'};
 target.append(el('p',phase[cup.phase]+' • '+cup.count+'/'+cup.size+' participantes • '+(cup.game==='velha'?'Jogo da velha':'Conecta 4')));
 if(cup.stage==='groups')target.append(el('h3','Fase de grupos • Rodada '+cup.groupRound+'/3'));
 else if(cup.stage==='knockout')target.append(el('h3','Eliminatórias • Fase '+cup.round));
 if(cup.champion)target.append(el('h3','Campeão: '+cup.champion));
 for(const g of cup.groups){const panel=el('section',undefined,'cup-group');panel.append(el('h3','Grupo '+g.name));const table=el('table'),header=el('tr');
 for(const t of ['Pos.','Jogador','J','V','E','D','Pts'])header.append(el('th',t));table.append(header);
 g.rows.forEach((r,i)=>{const row=el('tr',undefined,i<2?'qualifying':'');for(const v of [i+1,r.player,r.played,r.w,r.d,r.l,r.points])row.append(el('td',String(v)));table.append(row);});panel.append(table);target.append(panel);}
 if(cup.phase==='playing')for(const p of cup.pairs){const row=el('div',undefined,'room');row.append(el('span',p.players.join(' × ')+' • '+(p.settled?p.winner?'Venceu '+p.winner:'Empate':'Em disputa')));if(state.rooms.some(r=>r.key===p.room))row.append(button('Ver mesa',()=>{selected=p.room;show();$('table').scrollIntoView({block:'nearest'});}));target.append(row);}
 target.append(el('p','3 pts por vitória, 1 por empate. Desempate: vitórias e ordem do sorteio.'));
}
