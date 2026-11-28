import {unoRoute} from './unoVisual.js';
import sharp from 'sharp';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {directFunImage} from './funMedia.js';
import {stickerAuthor} from './studio.js';
const exec=promisify(execFile),MB=1048576;
export const studio8Names=['studio8','figeditar','fotofiltro','meme8','fundo8','videoeditar','audioeditar','cartao8'];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const clean=(v,n=80)=>Array.from(String(v||'').replace(/[\p{Cc}\p{Cf}]/gu,'').replace(/\s+/g,' ').trim()).slice(0,n).join('');
const svg=(w,h,s)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><g font-family="sans-serif">'+s+'</g></svg>');
const text=(x,y,v,size=28,color='#fff')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="bold" fill="'+color+'">'+esc(v)+'</text>';
const lines=(s,n)=>{const a=Array.from(s),r=[];while(a.length)r.push(a.splice(0,n).join(''));return r;};
const filterNames=['natural','cinza','sepia','quente','frio','vintage','nitido','contraste','suave','invertido'];
export async function photo8(input,arg){
 const [preset,amount='100',...extra]=String(arg).trim().toLowerCase().split(/\s+/);
 if(extra.length||!filterNames.includes(preset)||!/^(25|50|75|100)$/.test(amount))throw Error('preset');
 const k=Number(amount)/100;
 let s=sharp(input,{limitInputPixels:12000000}).rotate().resize(1000,1000,{fit:'inside',withoutEnlargement:true});
 if(preset==='cinza')s=s.modulate({saturation:1-k});
 if(preset==='sepia'||preset==='vintage'){const m=[[.393,.769,.189],[.349,.686,.168],[.272,.534,.131]];s=s.recomb(m.map((r,i)=>r.map((v,j)=>v*k+(i===j?1-k:0))));}
 if(preset==='quente')s=s.linear([1+.13*k,1+.035*k,1-.12*k],[0,0,0]);
 if(preset==='frio')s=s.linear([1-.10*k,1+.02*k,1+.13*k],[0,0,0]);
 if(preset==='nitido')s=s.sharpen({sigma:.5+k});
 if(preset==='contraste')s=s.linear(1+.5*k,-64*k);
 if(preset==='suave')s=s.blur(.5+1.5*k);
 if(preset==='invertido')s=s.linear(1-2*k,255*k);
 return {image:await s.png().toBuffer(),caption:'Evolution Studio • '+preset+' '+amount+'%'};
}
export async function sticker8(input,arg){
 const [mode,caption='',...extra]=String(arg).split('|').map(x=>x.trim());
 if(extra.length||!['quadrado','circular','borda','texto','espelho'].includes(mode)||caption.length>60)throw Error('mode');
 let base=sharp(input,{limitInputPixels:12000000}).rotate().resize(512,512,{fit:mode==='circular'?'cover':'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha();
 if(mode==='espelho')base=base.flop();
 let b=await base.png().toBuffer();
 if(mode==='circular')b=await sharp(b).composite([{input:svg(512,512,'<circle cx="256" cy="256" r="254" fill="white"/>'),blend:'dest-in'}]).png().toBuffer();
 if(mode==='borda')b=await sharp(b).composite([{input:svg(512,512,'<rect x="9" y="9" width="494" height="494" rx="32" fill="none" stroke="#c8a7ff" stroke-width="18"/>')}]).png().toBuffer();
 if(mode==='texto'||caption){const l=lines(clean(caption,60),20);if(!l.length)throw Error('text');const y=512-l.length*37-12;b=await sharp(b).composite([{input:svg(512,512,'<rect x="8" y="'+y+'" width="496" height="'+(512-y-8)+'" rx="12" fill="#201831" opacity=".9"/>'+l.map((v,i)=>text(256,y+29+i*37,v,27)).join(''))}]).png().toBuffer();}
 for(const q of [75,55,35]){const sticker=await sharp(b).webp({quality:q}).toBuffer();if(sticker.length<=450000)return {sticker};}
 throw Error('size');
}
export async function meme8(input,arg){
 const [style,top,bottom='',...extra]=String(arg).split('|').map(x=>x.trim());
 if(extra.length||!['classico','cartaz','quadrinho'].includes(style)||!top||top.length>80||bottom.length>80)throw Error('meme');
 const bg=style==='quadrinho'?'#f4d99c':style==='cartaz'?'#221c39':'#151923',ink=style==='quadrinho'?'#231c2d':'#fff';
 const photo=await sharp(input,{limitInputPixels:12000000}).rotate().resize(640,480,{fit:'contain',background:bg}).flatten({background:bg}).png().toBuffer();
 const a=lines(clean(top),30),b=lines(clean(bottom),30),head=30+36*a.length,tail=30+36*b.length,h=head+480+tail;
 const art=svg(680,h,a.map((v,i)=>text(340,35+i*36,v,29,ink)).join('')+b.map((v,i)=>text(340,head+480+35+i*36,v,29,ink)).join(''));
 return {image:await sharp({create:{width:680,height:h,channels:3,background:bg}}).composite([{input:photo,left:20,top:head},{input:art}]).jpeg({quality:85}).toBuffer(),caption:'Evolution Studio • meme '+style};
}
export async function background8(input,arg=''){
 const m=/^(auto|#?[a-f0-9]{6})(?: (15|25|35|45))?$/i.exec(arg||'auto');if(!m)throw Error('color');
 const tol=Number(m[2]||25),{data,info}=await sharp(input,{limitInputPixels:12000000}).rotate().resize(768,768,{fit:'inside',withoutEnlargement:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true}),w=info.width,h=info.height;
 const rgb=i=>[data[4*i],data[4*i+1],data[4*i+2]];
 const sample=[0,w-1,(h-1)*w,w*h-1].filter(i=>data[4*i+3]>0).map(rgb);
 const colors=m[1].toLowerCase()==='auto'?sample:[[0,2,4].map(i=>parseInt(m[1].replace('#','').slice(i,i+2),16))];
 if(!colors.length)return {document:await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer(),mimetype:'image/png',fileName:'iris-fundo.png',caption:'Imagem já possui bordas transparentes.'};
 const seen=new Uint8Array(w*h),q=new Int32Array(w*h);let read=0,write=0;
 function visit(i){if(seen[i])return;seen[i]=1;const p=4*i;let d=Infinity;for(const c of colors)d=Math.min(d,Math.max(Math.abs(c[0]-data[p]),Math.abs(c[1]-data[p+1]),Math.abs(c[2]-data[p+2])));if(data[p+3]===0||d<=tol){data[p+3]=Math.round(data[p+3]*Math.max(0,Math.min(1,(d-tol*.6)/(tol*.4))));q[write++]=i;}}
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
 while(read<write){const i=q[read++],x=i%w,y=Math.floor(i/w);if(x)visit(i-1);if(x<w-1)visit(i+1);if(y)visit(i-w);if(y<h-1)visit(i+w);}
 const document=await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer();
 return {document,mimetype:'image/png',fileName:'iris-fundo.png',caption:'PNG transparente • remoção por cor conectada às bordas, não segmentação por IA.'};
}
async function workspace(fn){const dir=await mkdtemp(join(tmpdir(),'iris8-'));try{return await fn(dir);}finally{await rm(dir,{recursive:true,force:true});}}
async function ff(args){await exec('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y',...args],{timeout:18000,maxBuffer:65536});}
async function bounded(path,limit){const s=await stat(path);if(s.size<64||s.size>limit)throw Error('output');return readFile(path);}
export async function video8(input,arg){
 if(input.length>10*MB||input.toString('ascii',4,8)!=='ftyp')throw Error('video');
 const m=/^cortar (\d{1,3}) (5|10|15|20)$/.exec(arg),speed=/^velocidade (0\.5|1\.5|2)$/.exec(arg);
 if(!m&&!speed&&!['girar','espelho','mudo','quadrado'].includes(arg))throw Error('command');
 if(m&&Number(m[1])>600)throw Error('start');
 return workspace(async d=>{const src=join(d,'in.mp4'),dst=join(d,'out.mp4');await writeFile(src,input,{mode:0o600});
 const vf=['scale=480:480:force_original_aspect_ratio=decrease:force_divisible_by=2'];
 if(arg==='girar')vf.unshift('transpose=1');if(arg==='espelho')vf.unshift('hflip');if(arg==='quadrado')vf.push('pad=480:480:(ow-iw)/2:(oh-ih)/2');
 if(speed)vf.push('setpts=PTS/'+speed[1]);
 // Speed changes deliberately omit audio rather than produce mismatched sound.
 await ff(['-protocol_whitelist','file','-f','mov','-threads','1','-max_pixels','4000000',...(m?['-ss',m[1]]:[]),'-i',src,'-t',m?m[2]:'20','-map','0:v:0',...(arg==='mudo'||speed?['-an']:['-map','0:a:0?','-c:a','aac','-b:a','64k']),'-sn','-dn','-vf',vf.join(','),'-filter_threads','1','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-threads','1','-fs','4000000','-movflags','+faststart',dst]);
 return {video:await bounded(dst,4000000),mimetype:'video/mp4',caption:'Evolution Studio • '+arg+(speed?' (sem áudio)':'')};});
}
export async function audio8(input,mime,arg){
 const m=/^cortar (\d{1,3}) (5|10|15|20|30)$/.exec(arg),vol=/^volume (50|75|100|125|150)$/.exec(arg),speed=/^velocidade (0\.5|1\.5|2)$/.exec(arg);
 const format=mime==='audio/mpeg'?'mp3':mime==='audio/wav'?'wav':mime?.startsWith('audio/ogg')?'ogg':null;
 if(!format||input.length>5*MB||(!m&&!vol&&!speed&&!['fade','limpar'].includes(arg))||m&&Number(m[1])>600)throw Error('audio');
 return workspace(async d=>{const src=join(d,'in.'+format),dst=join(d,'out.ogg');await writeFile(src,input,{mode:0o600});
 const filter=vol?'volume='+Number(vol[1])/100:speed?'atempo='+speed[1]:arg==='fade'?'afade=t=in:d=1':arg==='limpar'?'highpass=f=90,lowpass=f=7000':'anull';
 await ff(['-protocol_whitelist','file','-f',format,'-threads','1',...(m?['-ss',m[1]]:[]),'-i',src,'-t',m?m[2]:'30','-map','0:a:0','-vn','-sn','-dn','-af',filter,'-ac','1','-ar','48000','-c:a','libopus','-b:a','48k','-threads','1',dst]);
 return {audio:await bounded(dst,500000),mimetype:'audio/ogg; codecs=opus',ptt:false};});
}
const themes={festa:['#432c67','#fbd484'],amizade:['#244c57','#9fe5ca'],neon:['#191833','#d8a2ff'],oceano:['#153751','#96dcf4']};
export async function card8(arg){
 const [theme,title,message='',...extra]=String(arg).split('|').map(x=>x.trim());if(extra.length||!Object.hasOwn(themes,theme)||!title||title.length>42||message.length>80)throw Error('card');
 const [bg,accent]=themes[theme],a=lines(clean(title,42),24),b=lines(clean(message,80),30);
 return workspace(async d=>{for(let i=0;i<8;i++){const dots=Array.from({length:12},(_,j)=>'<circle cx="'+(20+(j*67+i*14)%440)+'" cy="'+(18+(j*43+i*19)%300)+'" r="'+(2+j%4)+'" fill="'+accent+'" opacity=".5"/>').join('');const art=svg(480,340,'<rect width="480" height="340" fill="'+bg+'"/>'+dots+'<rect x="22" y="44" width="436" height="250" rx="22" fill="'+bg+'" stroke="'+accent+'" stroke-width="2"/>'+a.map((v,j)=>text(240,115+j*40,v,32,accent)).join('')+b.map((v,j)=>text(240,200+j*30,v,23)).join('')+text(240,320,'ÍRIS • EVOLUTION STUDIO',14,accent));await writeFile(join(d,'f'+i+'.png'),await sharp(art).png().toBuffer());}
 const dst=join(d,'out.mp4');await ff(['-threads','1','-framerate','4','-i',join(d,'f%d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-an','-threads','1','-movflags','+faststart',dst]);return {video:await bounded(dst,1500000),gifPlayback:true,caption:'Cartão animado • '+clean(title,42)};});
}
async function direct(msg,b,type,max){
 let m=msg?.message?.[type+'Message'];
 if(!m&&type==='audio'){const ctx=msg?.message?.extendedTextMessage?.contextInfo,who=unoRoute(msg?.key?.participant),quoted=unoRoute(ctx?.participant);if(who&&quoted===who&&ctx?.stanzaId&&!ctx.expiration&&(!ctx.remoteJid||ctx.remoteJid===msg.key.remoteJid))m=ctx.quotedMessage?.audioMessage;}
 if(!m||m.viewOnce||m.contextInfo?.expiration||Number(m.fileLength||0)>max)throw Error('media');
 if(m.url){const u=new URL(m.url);if(u.protocol!=='https:'||u.username||u.password||u.port||!(u.hostname==='whatsapp.net'||u.hostname.endsWith('.whatsapp.net')))throw Error('url');}
 const stream=await b.downloadContentFromMessage(m,type),parts=[];let n=0;for await(const c of stream){n+=c.length;if(n>max){stream.destroy?.();throw Error('size');}parts.push(c);}return {data:Buffer.concat(parts),mime:m.mimetype};
}
export const studioGuide='🎨 Evolution Studio\nEnvie imagem própria/autorizada na legenda:\n:figeditar circular | texto\n:fotofiltro quente 75\n:meme8 quadrinho | topo | rodapé\n:fundo8 auto 25\nVídeo MP4 direto: :videoeditar cortar 0 10 | girar | espelho | quadrado | mudo | velocidade 2\nResponda ao seu próprio áudio: :audioeditar cortar 0 10 | volume 125 | velocidade 1.5 | fade | limpar\n:cartao8 festa | Parabéns! | Muitas felicidades\n:pacotes8 criar nome';
export async function studioFeature8(msg,b,name,arg){
 try{
 if(name==='studio8')return studioGuide;
 if(name==='cartao8')return await card8(arg);
 if(name==='videoeditar'){const m=await direct(msg,b,'video',10*MB);if(m.mime!=='video/mp4')throw Error('format');return await video8(m.data,arg);}
 if(name==='audioeditar'){const m=await direct(msg,b,'audio',5*MB);return await audio8(m.data,m.mime,arg);}
 const input=await directFunImage(msg,b);
 if(name==='figeditar')return await sticker8(input,arg);
 if(name==='fotofiltro')return await photo8(input,arg);
 if(name==='meme8')return await meme8(input,arg);
 if(name==='fundo8')return await background8(input,arg);
 }catch{return 'Não consegui editar. Use mídia própria/autorizada (imagem até 5 MB, MP4 até 10 MB, áudio até 5 MB). Veja :studio8.';}
 return null;
}
export async function packs8({state,id,arg='',loadImage}){
 const p=state.players?.[id],out=(text,changed=false)=>({text,changed});if(!p)return out('Use :perfil.');
 const packs=p.packs8||[],cmd=String(arg).trim(),create=/^criar ([\p{L}\p{N} _-]{1,24})$/u.exec(cmd);
 if(create){if(packs.length>=3||packs.some(x=>x.name.toLowerCase()===create[1].toLowerCase()))return out('Limite de 3 pacotes ou nome repetido.');p.packs8=packs;packs.push({name:create[1],items:[]});return out('Pacote '+packs.length+' criado.',true);}
 if(!cmd||cmd==='listar')return out('Pacotes Evolution (até 3, 5 figurinhas cada):\n'+packs.map((x,i)=>(i+1)+'. '+x.name+' • '+x.items.length+'/5').join('\n')+'\n:pacotes8 criar nome | adicionar 1 | pegar 1 1 | remover 1 1 | apagar 1');
 const m=/^(adicionar|pegar|remover|apagar) ([1-3])(?: ([1-5]))?$/.exec(cmd);if(!m||!packs[Number(m[2])-1])return out('Pacote inválido.');const pack=packs[Number(m[2])-1],i=Number(m[3])-1;
 if(m[1]==='apagar'&&!m[3]){packs.splice(Number(m[2])-1,1);return out('Pacote apagado.',true);}
 if(m[1]==='adicionar'&&!m[3]){if(pack.items.length>=5)return out('Pacote cheio.');try{const input=await loadImage(),data=await sharp(input,{limitInputPixels:12000000}).resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:25}).toBuffer(),v=data.toString('base64');const used=Object.values(state.players).reduce((n,p)=>n+(p.packs8||[]).reduce((s,x)=>s+x.items.reduce((a,v)=>a+v.length,0),0),0);if(v.length>60000||used+v.length>400000)return out('Limite de armazenamento.');pack.items.push(v);return out('Figurinha '+pack.items.length+' salva.',true);}catch{return out('Envie imagem própria na legenda.');}}
 if(!pack.items[i])return out('Figurinha inválida.');
 if(m[1]==='remover'){pack.items.splice(i,1);return out('Figurinha removida.',true);}
 if(m[1]==='pegar')return out(await stickerAuthor(Buffer.from(pack.items[i],'base64'),'Íris Cloud',pack.name));
 return out('Comando inválido.');
}
