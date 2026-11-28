import assert from 'node:assert/strict';
import sharp from 'sharp';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {photo8,sticker8,meme8,background8,card8,video8,audio8,packs8,studio8Names,studioFeature8} from './studio8.js';
import {parseExtra} from './features.js';
const src=await sharp({create:{width:100,height:100,channels:3,background:'#ffffff'}}).composite([{input:await sharp({create:{width:40,height:40,channels:3,background:'#dd2244'}}).png().toBuffer(),left:30,top:30}]).png().toBuffer();
for(const name of [...studio8Names,'pacotes8'])assert.equal(parseExtra(':'+name,true).name,name);
for(const f of ['natural','cinza','sepia','quente','frio','vintage','nitido','contraste','suave','invertido'])assert.equal((await sharp((await photo8(src,f+' 50')).image).metadata()).width,100);
await assert.rejects(photo8(src,'quente 400'));
for(const m of ['quadrado','circular','borda','espelho','texto | Olá']){const s=await sticker8(src,m);assert.equal((await sharp(s.sticker).metadata()).width,512);assert.ok(s.sticker.length<=450000);}
const circle=await sharp((await sticker8(src,'circular')).sticker).ensureAlpha().raw().toBuffer();assert.equal(circle[3],0);
const bg=await background8(src,'auto 25'),raw=await sharp(bg.document).ensureAlpha().raw().toBuffer();assert.equal(raw[3],0);assert.equal(raw[(50*100+50)*4+3],255);assert.equal(bg.mimetype,'image/png');
for(const style of ['classico','cartaz','quadrinho'])assert.equal((await sharp((await meme8(src,style+' | Teste < & > | Rodapé')).image).metadata()).width,680);
const a='a'.repeat(64),b='b'.repeat(64),state={players:{[a]:{stickerPack4:{name:'antigo',items:[]}},[b]:{}}};
const pack=(arg,id=a)=>packs8({state,id,arg,loadImage:async()=>src});
assert.ok((await pack('criar Amigos')).changed);assert.ok((await pack('criar Escola')).changed);assert.ok((await pack('adicionar 2')).changed);assert.ok((await pack('pegar 2 1')).text.sticker);assert.equal((await pack('pegar 2 1',b)).changed,false);assert.ok((await pack('apagar 2')).changed);assert.equal(state.players[a].stickerPack4.name,'antigo');
const dir=await mkdtemp(join(tmpdir(),'iris-studio-test-'));const ff=promisify(execFile);
try{
 const v=join(dir,'test.mp4'),au=join(dir,'test.wav');
 await ff('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','color=c=red:s=128x96:r=8:d=2','-f','lavfi','-i','sine=frequency=440:duration=2','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest','-threads','1',v]);
 await ff('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:duration=2',au]);
 const vi=await readFile(v),ai=await readFile(au);
 for(const arg of ['girar','cortar 0 5','velocidade 2','quadrado'])assert.equal((await video8(vi,arg)).video.toString('ascii',4,8),'ftyp');
 for(const arg of ['volume 125','velocidade 1.5','limpar','cortar 0 5'])assert.equal((await audio8(ai,'audio/wav',arg)).audio.toString('ascii',0,4),'OggS');
 assert.equal((await card8('festa | Parabéns | Boas partidas')).video.toString('ascii',4,8),'ftyp');
 const fake={downloadContentFromMessage:async()=>{throw Error('must not download');}};
 assert.equal(typeof await studioFeature8({message:{imageMessage:{viewOnce:true}}},fake,'figeditar','circular'),'string');
 assert.equal(typeof await studioFeature8({message:{extendedTextMessage:{contextInfo:{participant:'5511999999999@s.whatsapp.net',stanzaId:'a',quotedMessage:{audioMessage:{mimetype:'audio/wav'}}}}},key:{participant:'5511888888888@s.whatsapp.net'}},fake,'audioeditar','limpar'),'string');
}finally{await rm(dir,{recursive:true,force:true});}
console.log('Iris: Evolution Studio filters, circular stickers, transparent PNG, meme layouts, isolated packs, video and audio editing, animated cards and media privacy tests passed');
