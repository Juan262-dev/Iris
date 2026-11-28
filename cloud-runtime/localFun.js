import { randomInt } from 'node:crypto';
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const lines = [
    [/\b(o que voce faz|o que sabe fazer|ajuda)\b/,['Posso organizar enquetes, jogar e converter mídias autorizadas. Veja :menu.']],
    [/\b(boa sorte|parabens)\b/,['Valeu! Bom jogo para todos.','Que tal uma nova rodada?']],
    [/\b(xadrez|jogar)\b/,['Para jogar, use :menu jogos. Depois envie as jogadas curtas.']],
    [/^(oi|ola|e ai|opa)( |$)/,['Oi! Como vai?','Olá! Quer jogar um quiz?']],
    [/\b(bom dia|boa tarde|boa noite)\b/,['Que seu dia seja tranquilo!','Olá! Espero que esteja tudo bem.']],
    [/\b(obrigado|obrigada|valeu)\b/,['Por nada!','Disponha!']],
    [/\b(como vai|tudo bem|como voce esta)\b/,['Estou funcionando! Quer conhecer meus comandos?']],
    [/\b(quem e voce|seu nome)\b/,['Sou a Íris, um bot de comandos e jogos.']],
    [/\b(pi ada|piada)\b/,['Por que o livro de matemática ficou triste? Porque tinha muitos problemas!']],
    [/\b(tchau|ate logo)\b/,['Até mais!']],
];
export function localReply(arg) {
    if (!String(arg || '').trim()) return '🌸 Use :chat seguido de uma saudação ou pergunta simples. São respostas prontas, sem IA.';
    const t = normalize(arg);
    for (const [pattern, replies] of lines) if(pattern.test(t)) return '🌸 Íris (resposta local): '+replies[randomInt(replies.length)];
    return '🌸 Íris (resposta local): Ainda não tenho uma frase para isso. Experimente :menu.';
}
const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export const winner = b => wins.some(a=>a.every(i=>b[i]==='X'))?'X':wins.some(a=>a.every(i=>b[i]==='O'))?'O':null;
export function perfectVelha(board){
 const b=board.slice();
 function score(side,depth){const w=winner(b);if(w==='O')return 10-depth;if(w==='X')return depth-10;if(b.every(Boolean))return 0;let best=side==='O'?-Infinity:Infinity;for(let i=0;i<9;i++)if(!b[i]){b[i]=side;const n=score(side==='O'?'X':'O',depth+1);b[i]='';best=side==='O'?Math.max(best,n):Math.min(best,n);}return best;}
 let best=-Infinity,move;for(const i of [4,0,2,6,8,1,3,5,7])if(!b[i]){b[i]='O';const n=score('X',1);b[i]='';if(n>best){best=n;move=i;}}return move;
}
const boardText = b => [0,3,6].map(start=>b.slice(start,start+3).map((v,i)=>v==='X'?'❌':v==='O'?'⭕':String(start+i+1)).join(' │ ')).join('\n');
const words = ['PLANETA','ESCOLA','CADERNO','FLORESTA','OCEANO','JANELA','FUTEBOL','AMIZADE','MUSICA','BIBLIOTECA','GIRASSOL','HORIZONTE','CHOCOLATE','ABACAXI','BORBOLETA','GEOLOGIA','TELESCOPIO','CACHOEIRA','ORQUESTRA','MONTANHA','PRIMAVERA','LANTERNA','BICICLETA','AQUARELA','CIRCUITO','PLANICIE','CAMELO','JASMIM'];
export function makeLocalGames(games = new Map()) {
    const get = (key) => {const g=games.get(key);if(g && g.expires>Date.now())return g;games.delete(key);return null;};
    const put = (key,g) => {games.set(key,{...g,expires:Date.now()+600000});if(games.size>200)games.delete(games.keys().next().value);};
    return ({name,arg,jid,actor})=>{
        if(!actor)return '🌸 Participante não identificado.';
        const key=jid+':'+actor+':'+name;
        if(name==='velha'){
            if(!arg||arg==='mesa'){const old=get(key);if(old)return '🎮 Jogo da velha — sua vez.\n'+boardText(old.b);if(arg==='mesa')return 'Use :velha novo.';}
            if(!arg || /^novo(?: (facil|medio|dificil))?$/.test(arg)){const b=Array(9).fill('');put(key,{b,level:arg.split(' ')[1]||'medio'});return '🎮 Jogo da velha — você é X.\n'+boardText(b)+'\n:velha 1 até 9.';}
            if(arg==='sair'){games.delete(key);return 'Jogo encerrado.';}
            const g=get(key);if(!g)return 'Use :velha para começar.';
            if(!/^[1-9]$/.test(arg)||g.b[Number(arg)-1])return 'Escolha uma casa livre de 1 a 9.';
            const b=g.b;b[Number(arg)-1]='X';
            if(winner(b)==='X'){games.delete(key);return boardText(b)+'\nVocê venceu!';}
            const free=b.map((v,i)=>v? -1:i).filter(i=>i>=0);
            if(!free.length){games.delete(key);return boardText(b)+'\nEmpate!';}
            const canWin=side=>free.find(i=>{const trial=b.slice();trial[i]=side;return winner(trial)===side;});const best=g.level==='dificil'?perfectVelha(b):g.level==='facil'?undefined:canWin('O')??canWin('X');b[best??free[randomInt(free.length)]]='O';
            if(winner(b)==='O'||b.every(Boolean)){games.delete(key);return boardText(b)+(winner(b)?'\nÍris venceu!':'\nEmpate!');}
            put(key,{b,level:g.level||'medio'});return boardText(b)+'\nSua vez!';
        }
        if(name==='forca'){
            if(!arg||arg==='mesa'){const old=get(key);if(old)return [...old.word].map(l=>old.used.includes(l)?l:'_').join(' ')+'\nErros: '+old.errors+'/6 | Letras: '+old.used.join(', ');if(arg==='mesa')return 'Use :forca novo.';}
            if(!arg || arg==='novo'){const word=words[randomInt(words.length)];put(key,{word,used:[],errors:0});return '🔤 Adivinhe a palavra: '+Array(word.length).fill('_').join(' ')+'\nUse :forca letra. Você tem 6 tentativas erradas.';}
            if(arg==='sair'){games.delete(key);return 'Jogo encerrado.';}
            const g=get(key);if(!g)return 'Use :forca para começar.';
            const letter=normalize(arg).toUpperCase();
            if(/^[A-Z]{2,20}$/.test(letter)){if(letter===g.word){games.delete(key);return 'Você acertou! Palavra: '+g.word;}g.words??=[];if(g.words.includes(letter))return 'Palavra já tentada.';g.words.push(letter);g.errors++;if(g.errors>=6){games.delete(key);return 'Fim de jogo. Palavra: '+g.word;}put(key,g);return 'Palavra incorreta. Erros: '+g.errors+'/6. '+[...g.word].map(l=>g.used.includes(l)?l:'_').join(' ');}
            if(!/^[A-Z]$/.test(letter))return 'Envie uma letra ou uma palavra inteira.';
            if(g.used.includes(letter))return 'Letra já usada.';
            g.used.push(letter);if(!g.word.includes(letter))g.errors++;
            const shown=[...g.word].map(l=>g.used.includes(l)?l:'_');
            if(!shown.includes('_')||g.errors>=6){games.delete(key);return (!shown.includes('_')?'Você acertou! ':'Fim de jogo. ')+'Palavra: '+g.word;}
            put(key,g);return shown.join(' ')+'\nErros: '+g.errors+'/6 | Letras: '+g.used.join(', ');
        }
        return null;
    };
}
export const shop = Object.freeze({estrela:{name:'⭐ Estrela',price:20},medalha:{name:'🏅 Medalha',price:40},trofeu:{name:'🏆 Troféu',price:80},livro:{name:'📚 Livro de aventuras',price:35},cristal:{name:'💎 Cristal decorativo',price:65},coroa:{name:'👑 Coroa virtual',price:120}});
export function purchase(player, item) {
    if(!Object.hasOwn(shop,item))return 'Item não encontrado. Use :loja.';
    if(!player)return 'Use :perfil para participar.';
    if(player.coins<shop[item].price)return 'Moedas virtuais insuficientes.';
    player.inventory ??= {};
    if(Object.hasOwn(player.inventory,item))return 'Você já possui este item.';
    player.coins-=shop[item].price;player.inventory[item]=true;return null;
}
