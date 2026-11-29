import {game7Visual} from './gameVisual.js';
const out=(text,changed=false)=>({text,changed});
const clean=(s,n)=>{const v=String(s||'').replace(/[\p{Cc}\p{Cf}]/gu,' ').trim();return v&&Array.from(v).length<=n?v:null;};
const DAY=86400000;
export const quiz10Names=['quiz10'];
export function removeQuiz10(state,id){const q=state.quiz10;if(!q)return;q.ids=q.ids.filter(x=>x!==id);delete q.scores[id];delete q.answers[id];if(q.host===id)delete state.quiz10;else if(q.phase==='playing'&&q.ids.length===0)q.phase='done';}
export function quiz10Tick(state,now=Date.now()){if(state.quiz10?.expires<=now){delete state.quiz10;return true;}return false;}
export async function quiz10({state,id,arg='',owner=false,now=Date.now()}){
 const expired=quiz10Tick(state,now),reply=(v,c=false)=>out(v,c||expired),raw=String(arg||'').trim(),lower=raw.toLowerCase();
 let q=state.quiz10;
 if(!raw||lower==='ajuda')return reply('QUIZ PERSONALIZADO QUANTUM\n:quiz10 novo Título (responsável)\n:quiz10 pergunta Pergunta | A | B | C | D | 2\n:quiz10 entrar | iniciar | responder 1 | proxima | placar | sair\n2 a 10 perguntas; 2 a 12 jogadores. As mensagens de criação e as respostas são visíveis no grupo. Sem apostas.');
 if(lower.startsWith('novo ')){
 if(!owner||!state.players?.[id])return reply('Somente responsável com perfil.');
 if(q&&q.phase!=='done')return reply('Já existe quiz. Encerre antes de criar.');
 const title=clean(raw.slice(5),48);if(!title)return reply('Título inválido.');
 state.quiz10={host:id,title,questions:[],ids:[],scores:{},answers:{},index:0,phase:'draft',expires:now+DAY};return reply('Rascunho criado. Adicione perguntas.',true);
 }
 if(!q)return reply('Use :quiz10 ajuda.');
 const host=q.host===id&&owner;
 if(lower==='encerrar'){if(!host)return reply('Somente responsável que criou o quiz.');delete state.quiz10;return reply('Quiz encerrado.',true);}
 if(lower.startsWith('pergunta ')){
 if(!host||q.phase!=='draft'||q.questions.length>=10)return reply('Edição indisponível.');
 const p=raw.slice(9).split('|').map(s=>s.trim());if(p.length!==6||!/^[1-4]$/.test(p[5]))return reply('Use pergunta Texto | A | B | C | D | número correto.');
 const title=clean(p[0],100),opts=p.slice(1,5).map(s=>clean(s,40));if(!title||opts.some(x=>!x)||new Set(opts.map(x=>x.toLowerCase())).size!==4)return reply('Pergunta ou alternativas inválidas.');
 q.questions.push({title,opts,correct:Number(p[5])});q.expires=now+DAY;return reply('Pergunta '+q.questions.length+' adicionada.',true);
 }
 if(lower==='entrar'){if(q.phase!=='draft'||!state.players?.[id]||q.ids.includes(id)||q.ids.length>=12||id===q.host)return reply('Inscrição indisponível. O autor não compete.');q.ids.push(id);q.scores[id]=0;return reply('Inscrição registrada: '+q.ids.length+'/12.',true);}
 if(lower==='sair'){if(!q.ids.includes(id))return reply('Você não está inscrito.');removeQuiz10(state,id);return reply('Inscrição retirada.',true);}
 if(lower==='iniciar'){if(!host||q.phase!=='draft'||q.ids.length<2||q.questions.length<2)return reply('Responsável inicia com 2 ou mais perguntas e participantes.');q.phase='playing';q.expires=now+DAY;}
 else if(lower==='proxima'){if(!host||q.phase!=='playing')return reply('Somente responsável durante o quiz.');if(q.ids.some(x=>!Object.hasOwn(q.answers,x)))return reply('Aguarde os inscritos responderem ou saírem.');q.index++;q.answers={};q.expires=now+DAY;if(q.index>=q.questions.length)q.phase='done';}
 else if(/^responder [1-4]$/.test(lower)){
 if(q.phase!=='playing'||!q.ids.includes(id)||Object.hasOwn(q.answers,id))return reply('Resposta indisponível ou já registrada.');
 const v=Number(lower.slice(-1));q.answers[id]=v;if(v===q.questions[q.index].correct)q.scores[id]++;q.expires=now+DAY;
 return reply('Resposta registrada. '+Object.keys(q.answers).length+'/'+q.ids.length+' participantes.',true);
 }else if(!['mesa','placar','ver'].includes(lower))return reply('Use :quiz10 ajuda.');
 const current=q.questions[q.index],lines=[q.title,'Fase: '+q.phase+' • '+q.ids.length+' inscritos'];
 if(q.phase==='playing'&&lower!=='placar'){lines.push('Pergunta '+(q.index+1)+'/'+q.questions.length,current.title,...current.opts.map((s,i)=>(i+1)+'. '+s),':quiz10 responder N');}
 if(q.phase==='done')lines.push('Placar final (por ordem de inscrição)',...q.ids.map((x,i)=>'Jogador '+(i+1)+' • '+q.scores[x]+' acertos'));
 else if(lower==='placar')lines.push('O placar é exibido no fim do quiz.');
 return reply(await game7Visual({title:'QUIZ QUANTUM',sub:'Perguntas personalizadas',command:':quiz10',lines},state.game7?.theme||'iris'),['iniciar','proxima'].includes(lower));
}
