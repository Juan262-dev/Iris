import {randomInt} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {recordGame} from './profileCard.js';
export const catalog9={
 paciencia:['Paciência Klondike','solo','novo','comprar; w f1; t1 f1; t1 3 t2; mesa'],
 batalhapalavras:['Batalha de palavras','grupo','novo','entrar; iniciar; palpite palavra; placar'],
 logicacoop:['Desafio de lógica cooperativo','grupo','novo','entrar; iniciar; 1, 2 ou 3'],
 quizmilhao:['Quiz de perguntas','solo','novo','1 a 4; dica; pular; mesa (sem prêmios reais)'],
 gartic9:['Gartic Nexus — pixel art','grupo','novo','entrar; iniciar; palpite palavra'],
 futebol9:['Futebol por turnos','ambos','novo','entrar; iniciar; passe; drible; chute; defender; bot']
};
export const games9=Object.keys(catalog9);
const shared=new Set(['batalhapalavras','logicacoop','gartic9','futebol9']),DAY=86400000,BOT='iris-nexus-football',out=(text,changed=false)=>({text,changed});
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/\s+/g,' ');
const shuffle=(a,choose)=>{for(let i=a.length-1;i>0;i--){const j=choose(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const rank=c=>c%13+1,suit=c=>Math.floor(c/13),red=c=>suit(c)<2;
const card=c=>c==null?'—':(['A','2','3','4','5','6','7','8','9','10','J','Q','K'][rank(c)-1])+['♥','♦','♣','♠'][suit(c)];
const words=[['mundo','Planeta ou universo'],['livro','Objeto de leitura'],['ponte','Liga duas margens'],['verde','Cor das folhas'],['areia','Comum na praia'],['nuvem','No céu'],['pedra','Rocha'],['flor','Parte de uma planta'],['festa','Celebração'],['praia','Litoral'],['vento','Ar em movimento'],['trigo','Cereal']];
const quiz=[
 ['Qual número é primo?',['21','29','39','49'],2],
 ['Qual órgão bombeia o sangue?',['Pulmão','Estômago','Coração','Rim'],3],
 ['Qual a unidade básica de massa no SI?',['Litro','Metro','Quilograma','Segundo'],3],
 ['Quantos lados possui um hexágono?',['5','6','7','8'],2],
 ['Qual destes é um gás nobre?',['Oxigênio','Nitrogênio','Cloro','Hélio'],4],
 ['Qual é a capital do Ceará?',['Fortaleza','Recife','Teresina','Natal'],1],
 ['Qual é a raiz quadrada de 144?',['11','12','13','14'],2],
 ['Qual instrumento mede temperatura?',['Barômetro','Bússola','Termômetro','Régua'],3],
 ['Qual destes é um mamífero?',['Tartaruga','Sapo','Tubarão','Golfinho'],4],
 ['Em qual região fica o Acre?',['Nordeste','Norte','Centro-Oeste','Sul'],2],
 ['Qual é a unidade de frequência?',['Hertz','Watt','Volt','Joule'],1],
 ['Qual número completa 2, 6, 18, 54?',['72','108','162','216'],3]
];
const logic=[
 ['Ana chegou antes de Bia. Bia chegou antes de Caio. Quem chegou primeiro?',['Caio','Ana','Bia'],2],
 ['Há três caixas, uma vermelha, uma azul e uma verde. O livro não está na vermelha nem na verde. Onde está?',['Azul','Verde','Vermelha'],1],
 ['A soma de dois números é 12. Um é 5. Qual é o outro?',['6','8','7'],3],
 ['Se todos os quadrados são retângulos e esta figura é um quadrado, ela é...',['Um círculo','Um retângulo','Um triângulo'],2],
 ['Uma sequência alterna círculo e triângulo. Após círculo, triângulo, círculo, vem...',['Triângulo','Quadrado','Círculo'],1],
 ['Leo tem mais pontos que Rui; Rui tem mais que Mia. Quem tem menos?',['Leo','Rui','Mia'],3]
];
// Original locally rendered pixel-art patterns. 0 blank; colors match the renderer palette.
const drawings=[
 ['casa','moradia',['00010000','00111000','01111100','11111110','00222000','00232000','00232000','00222000']],
 ['arvore','natureza',['00020000','00222000','02222200','22222220','02222200','00010000','00010000','00111000']],
 ['barco','transporte',['00030000','00033000','00033300','00333330','00030000','11111111','01111110','55555555']],
 ['peixe','animal',['00000000','00111100','01111101','11511111','11111111','01111101','00111100','00000000']],
 ['flor','natureza',['00040000','00444000','04414400','00444000','00040000','00202000','00020000','00020000']],
 ['foguete','transporte',['00060000','00666000','00656000','00666000','00666000','04664000','04004000','00111000']]
];
const keyFor=(name,id)=>shared.has(name)?name:name+':'+id;
const base=s=>s.games9??={};
function startPatience(g,choose){
 const deck=shuffle(Array.from({length:52},(_,i)=>i),choose);g.table=[];g.hidden=[];g.foundations=[[],[],[],[]];g.waste=[];
 for(let i=0;i<7;i++){g.table.push(deck.splice(0,i+1));g.hidden.push(i);}g.stock=deck;
}
export function patienceMove(g,arg){
 if(arg==='comprar'||arg==='c'){if(g.stock.length)g.waste.push(g.stock.pop());else if(g.waste.length){g.stock=g.waste.slice().reverse();g.waste=[];}else return false;return true;}
 const m=/^(w|t[1-7]|f[1-4])(?: ([1-9]|1[0-3]))? (t[1-7]|f[1-4])$/.exec(arg);if(!m||m[1]===m[3])return false;
 const [_,src,qty,dst]=m,n=Number(qty||1),si=Number(src[1])-1,di=Number(dst[1])-1;
 const source=src==='w'?g.waste:src[0]==='t'?g.table[si]:g.foundations[si],target=dst[0]==='t'?g.table[di]:g.foundations[di];
 if(n>source.length||src[0]!=='t'&&n!==1||src[0]==='t'&&source.length-n<g.hidden[si])return false;
 const moving=source.slice(-n);
 for(let i=1;i<moving.length;i++)if(rank(moving[i-1])!==rank(moving[i])+1||red(moving[i-1])===red(moving[i]))return false;
 const first=moving[0],top=target.at(-1);
 if(dst[0]==='f'){if(n!==1||suit(first)!==di||rank(first)!==target.length+1)return false;}
 else if(top==null?rank(first)!==13:rank(top)!==rank(first)+1||red(top)===red(first))return false;
 target.push(...source.splice(-n));if(src[0]==='t'&&g.hidden[si]&&g.hidden[si]===source.length)g.hidden[si]--;return true;
}
function nextPuzzle(name,g,choose){
 const total=name==='batalhapalavras'?words.length:name==='gartic9'?drawings.length:name==='logicacoop'?logic.length:quiz.length;
 const free=Array.from({length:total},(_,i)=>i).filter(i=>!g.used.includes(i));g.index=free[choose(free.length)];g.used.push(g.index);g.hint=false;
 if(name==='batalhapalavras'){const s=words[g.index][0];let a=shuffle([...s],choose).join('');if(a===s)a=s.slice(1)+s[0];g.scramble=a;}
}
function init(name,g,choose){g.started=true;g.turn=0;g.moves=0;g.stage=0;g.used=[];g.scores=g.ids.map(()=>0);g.hint=false;
 if(name==='paciencia')startPatience(g,choose);
 else if(name==='futebol9'){g.pos=0;g.possession=0;g.defend=false;g.max=20;g.goals=[0,0];}
 else nextPuzzle(name,g,choose);
}
function football(g,action,choose){
 const p=g.turn,has=g.possession===p,dir=p===0?1:-1;
 if(!['passe','drible','chute','defender'].includes(action)||has&&action==='defender'||!has&&action!=='defender')return null;
 let notice='';
 if(!has){g.defend=true;notice='Defesa preparada.';}
 else if(action==='passe'||action==='drible'){const success=choose(100)<(action==='passe'?85:65)-(g.defend?15:0);
 if(success){g.pos=Math.max(-2,Math.min(2,g.pos+dir*(action==='passe'?1:2)));notice='Avanço no campo!';}
 else{g.possession=1-p;notice='A defesa recuperou a bola.';}g.defend=false;
 }else {const chance=dir*g.pos===2?75:dir*g.pos===1?45:15;if(choose(100)<chance-(g.defend?20:0)){g.goals[p]++;g.pos=0;g.possession=1-p;notice='GOOOL!';}else{g.possession=1-p;notice='Chute defendido.';}g.defend=false;}
 g.moves++;g.turn=1-p;return notice;
}
async function render(state,name,g,notice=''){
 const v={title:catalog9[name][0].toUpperCase(),sub:g.done?'Partida concluída':g.started?'Jogadas: '+g.moves:'Sala de espera',command:':'+name,lines:notice?[notice]:[]};
 if(!g.started)v.lines.push('Participantes: '+g.ids.length,'Use entrar e iniciar.');
 else if(name==='paciencia'){
 const rows=Math.max(1,...g.table.map(a=>a.length));v.grid={cols:7,rows,kind:'cells',values:Array.from({length:rows*7},(_,i)=>{const c=i%7,r=Math.floor(i/7);return r<g.hidden[c]?'▧':card(g.table[c][r])==='—'?'':card(g.table[c][r]);})};
 v.lines.push('Colunas T1–T7 • Estoque: '+g.stock.length,'Descarte W: '+card(g.waste.at(-1)),'Fundações F1–F4: '+g.foundations.map(a=>card(a.at(-1))).join(' | '),'comprar • w f1 • t1 f1 • t1 3 t2');
 }else if(name==='futebol9'){v.grid={cols:5,rows:3,kind:'cells',values:Array.from({length:15},(_,i)=>i===7+g.pos?'●':i===5||i===9?'▯':'')};v.lines.push('Placar '+g.goals.join(' × ')+' • '+g.moves+'/'+g.max+' turnos','Vez: '+(g.ids[g.turn]===BOT?'Íris':'Jogador '+(g.turn+1)),'Posse: Jogador '+(g.possession+1),g.turn===g.possession?'passe | drible | chute':'defender');}
 else {v.lines.push('Rodada '+Math.min(g.stage+1,g.rounds)+'/'+g.rounds);if(!g.done){
 if(name==='batalhapalavras'){v.lines.push(g.scramble.toUpperCase(),'Pista: '+words[g.index][1],'palpite palavra');}
 if(name==='gartic9'){const d=drawings[g.index];v.grid={cols:8,rows:8,kind:'pixels',values:d[2].join('').split('')};v.lines.push('Categoria: '+d[1],'palpite palavra');}
 if(name==='logicacoop'||name==='quizmilhao'){const q=(name==='logicacoop'?logic:quiz)[g.index];v.lines.push(q[0],...q[1].map((s,i)=>(i+1)+'. '+s));if(g.hint)v.lines.push('Dica: elimine a alternativa '+(q[2]===1?2:1)+'.');}
 }
 if(shared.has(name))v.lines.push('Placar: '+g.scores.map((n,i)=>'P'+(i+1)+' '+n).join(' | '));if(name==='logicacoop'&&!g.done)v.lines.push('Vez: Jogador '+(g.turn+1));if(name==='quizmilhao')v.lines.push('Acertos: '+g.scores[0]+' • sem prêmios reais.');}
 return game7Visual(v,state.game7?.theme||'iris');
}
function finish(state,name,g,now,completed=true){
 g.done=true;g.expires=now+3600000;
 const scores=name==='futebol9'?g.goals:g.scores,max=Math.max(...scores);
 for(const [i,id] of g.ids.entries())if(id!==BOT)recordGame(state,name,id,!completed?'l':name==='logicacoop'||g.ids.length===1?'c':scores[i]===max?scores.filter(x=>x===max).length>1?'d':'w':'l',scores[i]||0);
}
export function removeGames9(state,id){for(const [k,g] of Object.entries(state.games9||{}))if(g.ids.includes(id))delete state.games9[k];}
export async function game9({state,id,name,arg='',now=Date.now(),choose=randomInt}){
 if(!games9.includes(name))return null;arg=norm(arg);const d=base(state);let changed=false;for(const [k,r] of Object.entries(d))if(r.expires<=now){delete d[k];changed=true;}
 const key=keyFor(name,id);let g=d[key];const reply=(v,c=false)=>out(v,c||changed),show=(n='',c=false)=>render(state,name,g,n).then(v=>reply(v,c));
 if(!state.players?.[id])return reply('Use :perfil antes de jogar.');
 if(arg==='novo'||name==='futebol9'&&arg==='bot'){
 if(g&&!g.done)return reply('Partida ativa. Use mesa ou sair.');if(!g&&Object.keys(d).length>=40)return reply('Limite de partidas.');
 const solo=!shared.has(name)||arg==='bot';g=d[key]={ids:arg==='bot'?[id,BOT]:[id],rounds:name==='quizmilhao'?10:name==='logicacoop'?6:5,started:false,done:false,expires:now+DAY};
 if(solo)init(name,g,choose);return show('',true);}
 if(!g)return reply('Use :'+name+' novo.');
 if(!arg||['mesa','m','placar'].includes(arg))return show();
 if(arg==='entrar'){if(!shared.has(name)||g.started||g.ids.includes(id)||g.ids.length>=(name==='futebol9'?2:6))return reply('Inscrição indisponível.');g.ids.push(id);return show('Inscrito!',true);}
 if(!g.ids.includes(id))return reply('Você é espectador.');
 if(arg==='sair'){delete d[key];return reply('Partida encerrada.',true);}
 if(arg==='iniciar'){if(!shared.has(name)||g.started||g.ids[0]!==id||g.ids.length<2)return reply('Criador inicia após outro participante entrar.');init(name,g,choose);return show('',true);}
 if(!g.started||g.done)return reply('Partida não ativa.');
 let notice='';
 if(name==='paciencia'){if(!patienceMove(g,arg))return reply('Jogada inválida. Use comprar, w f1, t1 f1 ou t1 3 t2.');g.moves++;if(g.foundations.every(a=>a.length===13)){finish(state,name,g,now);notice='Paciência concluída!';}}
 else if(name==='futebol9'){if(g.ids[g.turn]!==id)return reply('Aguarde seu turno.');const n=football(g,arg,choose);if(!n)return reply('Com a bola: passe, drible ou chute. Sem a bola: defender.');notice=n;if(g.moves<g.max&&g.ids[g.turn]===BOT){const action=g.possession!==g.turn?'defender':-g.pos>=1?'chute':'drible';notice+=' Íris: '+football(g,action,choose);}if(g.moves>=g.max){finish(state,name,g,now);notice+=' Fim do jogo.';}}
 else {
 if(name==='logicacoop'&&g.ids[g.turn]!==id)return reply('Aguarde seu turno.');
 if(name==='quizmilhao'&&arg==='dica'){if(g.hintUsed)return reply('Dica já utilizada.');g.hintUsed=true;g.hint=true;return show('',true);}
 let correct=false,skip=name==='quizmilhao'&&arg==='pular';
 if(skip){if(g.skipUsed)return reply('Você já pulou uma pergunta.');g.skipUsed=true;}
 else if(name==='quizmilhao'||name==='logicacoop'){if(!/^[1-4]$/.test(arg)||name==='logicacoop'&&arg==='4')return reply('Escolha uma alternativa válida.');correct=Number(arg)===(name==='quizmilhao'?quiz:logic)[g.index][2];if(!correct&&name==='logicacoop')return reply('Reveja a pista com a equipe.');if(!correct){finish(state,name,g,now,false);return show('Resposta incorreta. Fim do desafio.',true);}}
 else {if(!/^palpite [a-z]{2,24}$/.test(arg))return reply('Use palpite palavra.');correct=arg.slice(8)===(name==='gartic9'?drawings:words)[g.index][0];if(!correct)return reply('Ainda não!');}
 if(correct)g.scores[g.ids.indexOf(id)]++;g.moves++;g.stage++;if(name==='logicacoop')g.turn=(g.turn+1)%g.ids.length;
 notice=skip?'Pergunta pulada.':'Acertou!';
 if(g.stage>=g.rounds){finish(state,name,g,now);notice+=' Desafio concluído.';}else nextPuzzle(name,g,choose);
 }
 if(!g.done)g.expires=now+DAY;return show(notice,true);
}
