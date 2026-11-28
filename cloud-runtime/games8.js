import {randomInt,randomBytes} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {recordGame} from './profileCard.js';
export const catalog8={
 campominado:['Campo Minado','solo','novo','a1 abre; f a1 marca; mesa'],
 kenken:['KenKen','solo','novo','a1 1; a1 0 apaga; conferir'],
 kakuro:['Kakuro','solo','novo','a1 1; a1 0 apaga; conferir'],
 mahjong:['Mahjong Solitaire','solo','novo','a1 a2 combina peças livres; mesa'],
 cobrinha:['Cobrinha por turnos','solo','novo','c b e d (direções); mesa'],
 tetris:['Tetris por turnos','solo','novo','e d r b (mover, girar, cair); soltar'],
 quizbandeiras:['Quiz de bandeiras','solo','novo','1, 2 ou 3'],
 quizgeografia:['Quiz de geografia','solo','novo','1, 2 ou 3'],
 escape:['Escape Room cooperativo','grupo','novo','entrar; iniciar; 1, 2 ou 3'],
 casos:['Investigação: novos casos','grupo','novo','entrar; iniciar; 1, 2 ou 3']
};
export const games8=Object.keys(catalog8),controls8=['evolution','temporada8','colecao8','equipe8','missao8','loja8'];
const group=new Set(['escape','casos']),themes=['iris','neon','madeira','oceano','amoled'];
const out=(text,changed=false)=>({text,changed}),day=86400000;
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
const month=t=>new Date(t).toISOString().slice(0,7);
function db(state){return state.evolution8??={matches:{},profiles:{},teams:{},season:'',scores:{},previous:null};}
function season(d,now){const m=month(now);if(d.season===m)return false;if(d.season)d.previous={season:d.season,top:Object.values(d.scores).sort((a,b)=>b-a).slice(0,10)};d.season=m;d.scores={};return true;}
function prof(d,id){return d.profiles[id]??={completed:0,points:0,items:[],active:'iris',badges:[],daily:'',dailyCount:0};}
function completion(state,d,name,g,now){for(const id of g.ids){if(!state.players?.[id])continue;const p=prof(d,id);p.completed++;p.points=Math.min(100000,p.points+10);if(p.daily!==new Date(now).toISOString().slice(0,10)){p.daily=new Date(now).toISOString().slice(0,10);p.dailyCount=0;}if(group.has(name))p.dailyCount++;for(const [n,b] of [[1,'Primeira descoberta'],[5,'Explorador de puzzles'],[20,'Colecionador Evolution']])if(p.completed>=n&&!p.badges.includes(b))p.badges.push(b);if(!p.items.includes(name))p.items.push(name);d.scores[id]=Math.min(100000,(d.scores[id]||0)+10);recordGame(state,name,id,'c',10);}}
function shuffle(a,choose){for(let i=a.length-1;i>0;i--){const j=choose(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const pos=(s,n)=>{const m=/^([a-h])([1-8])$/.exec(s);if(!m)return -1;const c=m[1].charCodeAt(0)-97,r=Number(m[2])-1;return r<n&&c<n?r*n+c:-1;};
const adjacent=(i,n)=>{const a=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const y=Math.floor(i/n)+dr,x=i%n+dc;if((dr||dc)&&y>=0&&y<n&&x>=0&&x<n)a.push(y*n+x);}return a;};
const flagQuiz=[
 ['Faixas verde, branca e vermelha, em ordem vertical.',['Itália','Japão','Canadá'],1,'italia'],
 ['Círculo vermelho sobre fundo branco.',['França','Japão','Suécia'],2,'japao'],
 ['Três faixas horizontais preta, vermelha e dourada.',['Alemanha','Argentina','Portugal'],1,'alemanha'],
 ['Três faixas verticais azul, branca e vermelha.',['Chile','França','México'],2,'franca']
];
const geography=[
 ['Qual é a capital do Ceará?',['Fortaleza','Recife','Natal'],1],
 ['Qual oceano banha o litoral brasileiro?',['Pacífico','Atlântico','Índico'],2],
 ['Em qual continente fica o Egito?',['África','Europa','Oceania'],1],
 ['Qual é a capital do Brasil?',['São Paulo','Brasília','Salvador'],2],
 ['Qual destes é um estado da Região Nordeste?',['Paraná','Ceará','Goiás'],2]
];
const rooms=[
 [['A porta tem três símbolos: lua, sol e estrela. O bilhete diz: procure o astro do dia.',['Lua','Sol','Estrela'],2],['A caixa mostra 2, 4, 6, ?. Qual é o próximo número?',['7','8','10'],2],['O mapa indica que a chave está onde se guardam livros.',['Biblioteca','Jardim','Cozinha'],1]],
 [['O relógio indica 3 horas. Quantos minutos há em três horas?',['120','180','300'],2],['A placa diz: tenho folhas, mas não sou árvore.',['Livro','Mesa','Relógio'],1],['A sequência é A, C, E, ?.',['F','G','H'],2]]
];
const cases=[
 [['A maquete da feira sumiu. O livro de registros diz que foi retirada para manutenção.',['Consultar registro','Acusar alguém','Ignorar'],1],['O registro aponta a sala de artes. Qual fonte confirma a localização?',['Rumor','Inventário da sala','Palpite'],2],['O inventário registra uma caixa marcada MAQUETE. Qual conclusão?',['Foi guardada para manutenção','Foi destruída','Foi vendida'],1]],
 [['Um livro está fora da estante. A ficha informa empréstimo para leitura coletiva.',['Verificar ficha','Procurar no pátio','Ignorar'],1],['A ficha indica devolução às 14h na biblioteca. Onde procurar?',['Biblioteca','Cantina','Quadra'],1],['O livro está sobre a mesa de devoluções. O que ocorreu?',['Empréstimo e devolução','Furto','Perda permanente'],1]]
];
const cages=[{cells:[0,1],target:3},{cells:[2,3],target:7},{cells:[4,8],target:5},{cells:[5,6],target:5},{cells:[7,11],target:3},{cells:[9,10],target:7},{cells:[12,13],target:5},{cells:[14,15],target:5}];
const shapes=[[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[0,1],[1,1],[2,1]],[[2,0],[0,1],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[1,0],[1,1],[2,1]]];
const snakeDirs={c:[0,-1],b:[0,1],e:[-1,0],d:[1,0]};
function snakeFood(g,choose){const free=Array.from({length:64},(_,i)=>i).filter(i=>!g.snake.includes(i));g.food=free.length?free[choose(free.length)]:-1;}
function piece(g,choose){g.shape=shapes[choose(shapes.length)].map(v=>v.slice());g.x=2;g.y=0;}
function fits(g,shape=g.shape,x=g.x,y=g.y){return shape.every(([a,b])=>a+x>=0&&a+x<6&&b+y>=0&&b+y<10&&!g.b[(b+y)*6+a+x]);}
function init(name,g,choose){
 g.started=true;g.moves=0;g.stage=0;g.turn=0;g.score=0;
 if(name==='campominado'){g.b=Array(36).fill(0);g.flags=[];g.mines=null;g.count=g.level==='dificil'?8:g.level==='facil'?4:6;}
 if(name==='kenken'){g.b=Array(16).fill(0);}
 if(name==='kakuro'){g.b=Array(9).fill(0);}
 if(name==='mahjong'){g.b=Array(24).fill(0);const values=shuffle(Array.from({length:12},(_,i)=>i+1),choose); // guaranteed removable mirrored pairs
 for(let r=0;r<4;r++)for(let c=0;c<3;c++)g.b[r*6+c]=g.b[r*6+5-c]=values[r*3+c];}
 if(name==='cobrinha'){g.snake=[27,26,25];g.dir='d';snakeFood(g,choose);}
 if(name==='tetris'){g.b=Array(60).fill(0);piece(g,choose);}
 if(group.has(name))g.case=choose(2);
}
const pool=(n,g)=>n==='quizbandeiras'?flagQuiz:n==='quizgeografia'?geography:n==='escape'?rooms[g.case]:cases[g.case];
const freeTile=(b,i)=>!!b[i]&&(i%6===0||!b[i-1]||i%6===5||!b[i+1]);
function checkKen(b){if(b.some(v=>!v))return false;for(let i=0;i<4;i++)if(new Set(b.slice(i*4,i*4+4)).size!==4||new Set(b.filter((_,j)=>j%4===i)).size!==4)return false;return cages.every(c=>c.cells.reduce((n,i)=>n+b[i],0)===c.target);}
function checkKak(b){return b.every(Boolean)&&[0,1,2].every(i=>{const r=b.slice(i*3,i*3+3),c=b.filter((_,j)=>j%3===i);return new Set(r).size===3&&new Set(c).size===3&&r.reduce((a,b)=>a+b,0)===[6,9,12][i]&&c.reduce((a,b)=>a+b,0)===[6,9,12][i];});}
async function image(name,g,theme,notice=''){
 const v={title:catalog8[name][0].toUpperCase(),sub:g.done?'Fim da partida':g.started?'Jogadas: '+g.moves:'Sala de espera',command:':'+name,lines:notice?[notice]:[]};
 const grid=(cols,rows,values,marks=[])=>v.grid={cols,rows,values:values.map(String),marks,coords:true,kind:'cells'};
 if(!g.started){v.lines.push('Participantes: '+g.ids.length+'/4','Use entrar, depois iniciar.');return game7Visual(v,theme);}
 if(name==='campominado'){grid(6,6,g.b.map((open,i)=>g.flags.includes(i)?'F':open?g.mines?.includes(i)?'X':String(adjacent(i,6).filter(j=>g.mines?.includes(j)).length):''),g.flags);v.lines.push('Minas: '+g.count+' • Marcadas: '+g.flags.length,'a1 abre • f a1 marca.');}
 if(name==='kenken'){grid(4,4,g.b.map((x,i)=>x||''));v.lines.push('Cada linha/coluna usa 1 a 4 sem repetir.','Somas das regiões: '+cages.map(c=>c.cells.map(i=>String.fromCharCode(97+i%4)+(Math.floor(i/4)+1)).join('+')+'='+c.target).join(' | '),'a1 2 preenche; conferir.');}
 if(name==='kakuro'){grid(3,3,g.b.map(x=>x||''));v.lines.push('Somas das linhas: 6 / 9 / 12','Somas das colunas: 6 / 9 / 12','Números 1–9, sem repetir na linha ou coluna.','a1 2 preenche; conferir.');}
 if(name==='mahjong'){grid(6,4,g.b.map(x=>x||''),g.b.map((_,i)=>i).filter(i=>freeTile(g.b,i)));v.lines.push('Combine dois símbolos iguais livres nas bordas.','Ex.: a1 f1 • versão plana de uma camada.');}
 if(name==='cobrinha'){grid(8,8,Array.from({length:64},(_,i)=>i===g.food?'●':g.snake.includes(i)?(i===g.snake[0]?'◆':'■'):''),g.snake);v.lines.push('Pontos: '+g.score+' • c b e d (direções).');}
 if(name==='tetris'){const b=g.b.map(x=>x?'■':'');if(!g.done)for(const [x,y] of g.shape){const i=(g.y+y)*6+g.x+x;if(i>=0&&i<60)b[i]='◆';}grid(6,10,b);v.lines.push('Linhas: '+g.score+' • e d r b | soltar','A cada comando a peça desce uma casa.');}
 if(name.startsWith('quiz')||group.has(name)){const p=pool(name,g),q=p[g.stage];if(q){v.lines.push('Etapa '+(g.stage+1)+'/'+p.length,q[0],...q[1].map((x,i)=>(i+1)+'. '+x));if(q[3])v.flag=q[3];if(group.has(name))v.lines.push('Vez: Jogador '+(g.turn+1));}}
 return game7Visual(v,theme);
}
export function removeGames8(state,id){const d=state.evolution8;if(!d)return;delete d.profiles[id];delete d.scores[id];for(const [k,g] of Object.entries(d.matches))if(g.ids.includes(id))delete d.matches[k];for(const [k,t] of Object.entries(d.teams)){t.ids=t.ids.filter(x=>x!==id);if(!t.ids.length)delete d.teams[k];}}
export async function game8({name,arg='',state,id,now=Date.now(),choose=randomInt}){
 if(!games8.includes(name)&&!controls8.includes(name))return null;
 const d=db(state);arg=norm(arg);let changed=season(d,now);
 for(const [k,g] of Object.entries(d.matches))if(g.expires<=now){delete d.matches[k];changed=true;}
 const reply=(s,c=false)=>out(s,c||changed);
 if(name==='evolution')return reply('Íris Cloud 8.0 Evolution\nNovos jogos: '+games8.map(k=>':'+k).join(' | ')+'\n:temporada8 | :colecao8 | :equipe8 | :missao8 | :loja8');
 if(name==='temporada8'){const values=Object.values(d.scores).sort((a,b)=>b-a).slice(0,10);return reply('Temporada '+d.season+' • jogos Evolution\nSua pontuação: '+(d.scores[id]||0)+'\nRanking anônimo:\n'+(values.map((v,i)=>(i+1)+'º • '+v+' pts').join('\n')||'Sem resultados.'));}
 if(controls8.includes(name)){if(!state.players?.[id])return reply('Use :perfil para registrar sua progressão.');const p=d.profiles[id]||{completed:0,points:0,items:[],badges:[],daily:'',dailyCount:0,active:'iris'};
 if(name==='colecao8')return reply('Álbum Evolution • '+p.completed+' desafios\nJogos: '+(p.items.join(', ')||'nenhum')+'\nMedalhas desbloqueadas: '+(p.badges.join(', ')||'nenhuma'));
 if(name==='missao8'){const n=p.daily===new Date(now).toISOString().slice(0,10)?p.dailyCount:0;return reply('Missão cooperativa diária: conclua 2 desafios Escape ou Casos com amigos. '+Math.min(n,2)+'/2. Cada conclusão vale 10 pontos Evolution.');}
 if(name==='loja8'){if(!arg)return reply('Pontos Evolution: '+p.points+'\nTemas cosméticos individuais dos novos jogos: neon, madeira, oceano, amoled • 20 pontos cada.\n:loja8 comprar neon | :loja8 usar neon');const m=/^(comprar|usar) (neon|madeira|oceano|amoled|iris)$/.exec(arg);if(!m)return reply('Comando inválido.');const q=prof(d,id);q.cosmetics??=[];if(m[1]==='comprar'){if(m[2]==='iris'||q.cosmetics.includes(m[2]))return reply('Tema já disponível.');if(q.points<20)return reply('Pontos insuficientes.');q.points-=20;q.cosmetics.push(m[2]);}else{if(m[2]!=='iris'&&!q.cosmetics.includes(m[2]))return reply('Adquira o tema antes.');q.active=m[2];}return reply('Personalização salva.',true);}
 if(name==='equipe8'){const t=Object.entries(d.teams).find(([,t])=>t.ids.includes(id));if(!arg||arg==='ver')return reply(t?'Equipe '+t[1].name+' • '+t[1].ids.length+'/4 participantes':'Use :equipe8 criar nome ou :equipe8 entrar nome.');if(arg==='sair'){if(!t)return reply('Você não participa.');t[1].ids=t[1].ids.filter(x=>x!==id);if(!t[1].ids.length)delete d.teams[t[0]];return reply('Você saiu da equipe.',true);}const m=/^(criar|entrar) ([a-z0-9_-]{2,18})$/.exec(arg);if(!m||t)return reply('Saia da equipe atual antes de criar/entrar.');if(m[1]==='criar'){if(Object.keys(d.teams).length>=20||Object.hasOwn(d.teams,m[2])||['__proto__','constructor','prototype'].includes(m[2]))return reply('Nome ou limite indisponível.');d.teams[m[2]]={name:m[2],ids:[id],seasonId:randomBytes(8).toString('hex')};}else{const team=Object.hasOwn(d.teams,m[2])?d.teams[m[2]]:null;if(!team||team.ids.length>=4)return reply('Equipe indisponível.');team.ids.push(id);}return reply('Equipe atualizada.',true);}
 }
 const key=group.has(name)?name:name+':'+id;let g=d.matches[key];const theme=group.has(name)?state.game7?.theme||'iris':d.profiles[id]?.active||state.game7?.theme||'iris';
 const render=(n='',c=false)=>image(name,g,theme,n).then(v=>reply(v,c));
 if(/^novo(?: (facil|medio|dificil))?$/.test(arg)){if(g&&!g.done)return reply('Partida ativa. Use mesa ou sair.');if(Object.keys(d.matches).length>=50)return reply('Limite de partidas atingido.');g=d.matches[key]={ids:[id],level:arg.split(' ')[1]||'medio',started:false,done:false,expires:now+day};if(!group.has(name))init(name,g,choose);return render('',true);}
 if(!g)return reply('Use :'+name+' novo.');
 if(arg==='mesa'||arg==='m'||arg==='assistir'||!arg)return render(g.result||'');
 if(arg==='entrar'){if(!group.has(name)||g.started||g.ids.includes(id)||g.ids.length>=4)return reply('Inscrição indisponível.');g.ids.push(id);return render('Inscrito!',true);}
 if(!g.ids.includes(id))return reply('Você é espectador.');
 if(arg==='sair'){delete d.matches[key];return reply('Partida encerrada.',true);}
 if(arg==='iniciar'){if(!group.has(name)||g.started||g.ids[0]!==id||g.ids.length<2)return reply('Criador inicia com pelo menos dois participantes.');init(name,g,choose);return render('',true);}
 if(!g.started||g.done)return reply('Partida não ativa. Use novo ou iniciar.');
 let win=false,loss=false,notice='';
 if(name==='campominado'){const i=pos(arg.replace(/^f /,''),6);if(i<0)return reply('Use a1 ou f a1.');if(arg.startsWith('f ')){if(g.b[i])return reply('Casa já aberta.');if(g.flags.includes(i))g.flags=g.flags.filter(x=>x!==i);else g.flags.push(i);}else{if(g.flags.includes(i)||g.b[i])return reply('Casa marcada ou já aberta.');if(!g.mines){const exclude=[i,...adjacent(i,6)];g.mines=shuffle(Array.from({length:36},(_,k)=>k).filter(k=>!exclude.includes(k)),choose).slice(0,g.count);}if(g.mines.includes(i)){g.b[i]=1;loss=true;}else{const queue=[i];while(queue.length){const k=queue.pop();if(g.b[k]||g.flags.includes(k)||g.mines.includes(k))continue;g.b[k]=1;if(!adjacent(k,6).some(x=>g.mines.includes(x)))queue.push(...adjacent(k,6));}win=g.b.filter(Boolean).length===36-g.count;}}}
 if(name==='kenken'||name==='kakuro'){if(arg==='conferir'){win=name==='kenken'?checkKen(g.b):checkKak(g.b);if(!win)return reply('Ainda há valores incorretos ou casas vazias.');}else{const m=/^([a-d][1-4]) ([0-9])$/.exec(arg),i=m?pos(m[1],name==='kenken'?4:3):-1;if(i<0||name==='kenken'&&Number(m[2])>4)return reply('Coordenada ou valor inválido.');g.b[i]=Number(m[2]);}}
 if(name==='mahjong'){const a=arg.split(' ').map(x=>{const m=/^([a-f])([1-4])$/.exec(x);return m?(Number(m[2])-1)*6+m[1].charCodeAt(0)-97:-1;});if(a.length!==2||a[0]===a[1]||!a.every(i=>i>=0&&freeTile(g.b,i))||g.b[a[0]]!==g.b[a[1]])return reply('Selecione duas peças iguais e livres.');for(const i of a)g.b[i]=0;win=g.b.every(x=>!x);}
 if(name==='cobrinha'){if(!Object.hasOwn(snakeDirs,arg))return reply('Use c, b, e ou d.');const [dx,dy]=snakeDirs[arg],[px,py]=snakeDirs[g.dir];if(dx===-px&&dy===-py)return reply('Não pode voltar sobre a própria cabeça.');const head=g.snake[0],x=head%8+dx,y=Math.floor(head/8)+dy,i=y*8+x,eat=i===g.food;if(x<0||x>=8||y<0||y>=8||(eat?g.snake:g.snake.slice(0,-1)).includes(i))loss=true;else{g.snake.unshift(i);g.dir=arg;if(eat){g.score++;snakeFood(g,choose);win=g.score>=10||g.food<0;}else g.snake.pop();}}
 if(name==='tetris'){if(!['e','d','r','b','soltar'].includes(arg))return reply('Use e, d, r, b ou soltar.');if(arg==='r'){let r=g.shape.map(([x,y])=>[-y,x]);const minX=Math.min(...r.map(v=>v[0])),minY=Math.min(...r.map(v=>v[1]));r=r.map(([x,y])=>[x-minX,y-minY]);if(fits(g,r))g.shape=r;}if(arg==='e'||arg==='d'){const x=g.x+(arg==='e'?-1:1);if(fits(g,g.shape,x,g.y))g.x=x;}if(arg==='soltar')while(fits(g,g.shape,g.x,g.y+1))g.y++;if(fits(g,g.shape,g.x,g.y+1))g.y++;else{for(const [x,y] of g.shape)g.b[(g.y+y)*6+g.x+x]=1;for(let r=9;r>=0;r--)if(g.b.slice(r*6,r*6+6).every(Boolean)){g.b.splice(r*6,6);g.b.unshift(...Array(6).fill(0));g.score++;r++;}win=g.score>=10;piece(g,choose);loss=!win&&!fits(g);}}
 if(name.startsWith('quiz')||group.has(name)){if(group.has(name)&&g.ids[g.turn]!==id)return reply('Aguarde seu turno.');const p=pool(name,g);if(!/^[123]$/.test(arg))return reply('Escolha 1, 2 ou 3.');if(Number(arg)!==p[g.stage][2])return reply('Resposta incorreta. Reveja a pista.');g.stage++;if(group.has(name))g.turn=(g.turn+1)%g.ids.length;win=g.stage===p.length;}
 g.moves++;g.expires=now+day;if(win||loss){g.done=true;g.result=win?'Desafio concluído!':'Fim da partida.';if(win)completion(state,d,name,g,now);else for(const k of g.ids)recordGame(state,name,k,'l');notice=g.result;}return render(notice,true);
}
