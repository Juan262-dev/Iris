import {randomInt} from 'node:crypto';
import {game7Visual} from './gameVisual.js';
import {recordGame} from './profileCard.js';
const out=(text,changed=false)=>({text,changed}),DAY=86400000;
const puzzles=[
 ['guarda-chuva',['guarda chuva','guardachuva'],'objetos','chuva'],
 ['relogio',['relogio'],'objetos','horas'],
 ['casa',['casa'],'lugares','moradia'],
 ['barco',['barco','veleiro'],'transporte','agua'],
 ['bicicleta',['bicicleta','bike'],'transporte','pedais'],
 ['arvore',['arvore'],'natureza','folhas'],
 ['foguete',['foguete'],'transporte','espaco'],
 ['peixe',['peixe'],'animais','aquario'],
 ['violao',['violao'],'musica','cordas'],
 ['sorvete',['sorvete'],'alimentos','gelado'],
 ['oculos',['oculos'],'objetos','visao'],
 ['bussola',['bussola'],'objetos','direcao']
];
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/[-\s]+/g,' ');
function select(g,choose){const free=puzzles.map((_,i)=>i).filter(i=>!g.used.includes(i));g.index=free[choose(free.length)];g.used.push(g.index);g.attempts=0;}
const name=(g,id)=>'Jogador '+(g.ids.indexOf(id)+1);
async function render(state,g,notice=''){
 const lines=[...(notice?[notice]:[])];
 if(g.started){lines.push('Rodada '+Math.min(g.round,g.rounds)+'/'+g.rounds,...g.ids.map(id=>name(g,id)+' • '+g.scores[id]+' pontos'));
 if(!g.done){lines.push('Categoria: '+puzzles[g.index][2],'Responda à imagem: palpite sua palavra.','Use dica ou pular (criador).');if(g.hint)lines.push('Dica: '+puzzles[g.index][3]);}}
 else lines.push('Entre com :imagemeacao entrar','Criador: :imagemeacao iniciar.');
 return game7Visual({title:'IMAGEM E AÇÃO',sub:g.done?'Placar final':g.started?'Adivinhe a ilustração':'Sala de espera',command:':imagemeacao',lines,pictogram:g.started&&!g.done?puzzles[g.index][0]:null},state.game7?.theme||'iris');
}
export function removeImagem(state,id){if(state.imagem8?.ids?.includes(id))delete state.imagem8;}
export async function imagem8({state,id,arg='',now=Date.now(),choose=randomInt}){
 arg=norm(arg);let g=state.imagem8;if(g?.expires<=now){delete state.imagem8;g=null;}
 const show=(n='',c=false)=>render(state,g,n).then(v=>out(v,c));
 const start=/^(novo|solo)(?: ([3-8]))?$/.exec(arg);
 if(start){if(g&&!g.done)return out('Partida ativa.');g=state.imagem8={ids:[id],rounds:Number(start[2]||5),round:1,used:[],scores:{[id]:0},started:start[1]==='solo',done:false,expires:now+DAY,hint:false};if(g.started)select(g,choose);return show('',true);}
 if(!g)return out('Use :imagemeacao novo ou :imagemeacao solo.');
 if(!arg||['mesa','m','placar'].includes(arg))return show();
 if(arg==='entrar'){if(g.started||g.ids.includes(id)||g.ids.length>=8)return out('Inscrição indisponível.');g.ids.push(id);g.scores[id]=0;return show('Inscrito!',true);}
 if(!g.ids.includes(id))return out('Você é espectador.');
 if(arg==='sair'){if(g.ids[0]===id||g.ids.length===1){delete state.imagem8;return out('Partida encerrada.',true);}g.ids=g.ids.filter(k=>k!==id);delete g.scores[id];return show('Participante saiu.',true);}
 if(arg==='iniciar'){if(g.started||g.ids[0]!==id||g.ids.length<2)return out('Criador inicia com 2–8 jogadores.');g.started=true;select(g,choose);return show('',true);}
 if(!g.started||g.done)return out('Partida não ativa.');
 if(arg==='dica'){g.hint=true;return show('',true);}
 const answer=puzzles[g.index],skip=arg==='pular'&&g.ids[0]===id,guess=arg.replace(/^palpite /,'');
 if(!skip&&!answer[1].some(a=>norm(a)===guess)){if(!/^palpite [a-z ]{2,40}$/.test(arg))return out('Use palpite seguido da palavra.');g.attempts++;if(g.attempts>=12){g.hint=true;}return out('Ainda não! Tente outra palavra.',true);}
 if(!skip)g.scores[id]+=g.hint?1:2;
 const notice=(skip?'Rodada pulada.':name(g,id)+' acertou!')+' Resposta: '+answer[1][0]+'.';
 g.round++;g.hint=false;g.expires=now+DAY;
 if(g.round>g.rounds){g.done=true;const max=Math.max(...Object.values(g.scores));const winners=g.ids.filter(k=>g.scores[k]===max);for(const k of g.ids)recordGame(state,'imagemeacao',k,g.ids.length===1?'c':winners.includes(k)?winners.length>1?'d':'w':'l',g.scores[k]);return show(notice+' '+(g.ids.length===1?'Desafio concluído.':winners.length===1?name(g,winners[0])+' venceu.':'Empate.'),true);}
 select(g,choose);return show(notice,true);
}
