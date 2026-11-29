import sharp from 'sharp';
import {randomBytes,createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {directFunImage} from './funMedia.js';
import {unoRoute} from './unoVisual.js';
const MB=1048576,exec=promisify(execFile);
export const studio9Names=['studio9','fig3d','figanim9','convite9','montagem9','avatar9','converter9','compactar9','slides9','cartao9'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const clean=(s,n)=>{s=String(s||'').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim();if(Array.from(s).length>n)throw Error('text length');return s;};
const svg=(w,h,body)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><g font-family="sans-serif">'+body+'</g></svg>');
const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const txt=(x,y,s,size,c='#fff',anchor='middle',weight=600)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+anchor+'" font-weight="'+weight+'">'+esc(s)+'</text>';
const themes={neon:['#10192c','#254663','#61e8cc'],festa:['#422558','#744b88','#f8d28b'],oceano:['#123a51','#245a71','#9ce5ee'],minimal:['#f0ede5','#d9e1db','#263e45']};
const palette=t=>{if(!Object.hasOwn(themes,t))throw Error('theme');return themes[t];};
function wrap(s,n){const rows=[];let line='';for(const word of s.split(' ')){let chunks=Array.from(word);while(chunks.length>n){if(line){rows.push(line);line='';}rows.push(chunks.splice(0,n).join(''));}const part=chunks.join('');if(line&&Array.from(line+' '+part).length>n){rows.push(line);line=part;}else line+=(line?' ':'')+part;}if(line)rows.push(line);return rows;}
function block(s,x,y,n,size,c,anchor='middle',step=size+11){return wrap(s,n).map((v,i)=>txt(x,y+i*step,v,size,c,anchor)).join('');}
function split(arg,max){const a=String(arg||'').split('|').map(s=>s.trim());if(a.length>max)return null;return a;}
const transparent={r:0,g:0,b:0,alpha:0};
async function png(input,w,h,fit='contain',bg=transparent){return sharp(input,{limitInputPixels:12000000}).rotate().resize(w,h,{fit,background:bg}).ensureAlpha().png().toBuffer();}
async function webp(input){for(const q of [78,55,35,20]){const sticker=await sharp(input).webp({quality:q,effort:2}).toBuffer();if(sticker.length<=450000)return {sticker};}throw Error('size');}
export async function sticker3d9(input,arg='neon'){
 const [,panel,accent]=palette(arg||'neon');
 const photo=await png(input,392,350,'contain');
 // Decorative extruded frame, not a 3D reconstruction of the source.
 const frame=svg(512,512,rect(44,79,424,390,'#141523',40)+rect(36,65,424,390,panel,40)+rect(30,52,424,390,accent,40)+rect(42,64,400,366,'#f4f0ea',30));
 const art=await sharp(frame).composite([{input:photo,left:46,top:72},{input:svg(512,512,'<path d="M60 78H425" stroke="#ffffff" stroke-opacity=".8" stroke-width="5" stroke-linecap="round"/><path d="M58 445H429" stroke="#101523" stroke-opacity=".4" stroke-width="5"/>')}]).png().toBuffer();
 return webp(art);
}
export async function animate9(input,arg){
 const m=/^(espelho|cinza|borda|velocidade)(?: (0\.5|2))?$/.exec(arg);
 if(!m||(m[1]==='velocidade')!==!!m[2])throw Error('mode');
 const meta=await sharp(input,{animated:true,limitInputPixels:8000000}).metadata(),pages=meta.pages||1,h=meta.pageHeight||meta.height;
 if(!['gif','webp'].includes(meta.format)||pages<2||pages>24||meta.width*h*pages>8000000)throw Error('frames');
 const delays=meta.delay||Array(pages).fill(100);if(delays.reduce((a,b)=>a+b,0)>6000)throw Error('duration');
 const speed=m[1]==='velocidade'?Number(m[2]):1,delay=delays.map(d=>Math.max(40,Math.round(d/speed)));
 if(delay.reduce((a,b)=>a+b,0)>6000)throw Error('duration');
 const raw=await sharp(input,{animated:true,limitInputPixels:8000000}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const width=raw.info.width,frameBytes=width*h*4;
 if(raw.data.length!==frameBytes*pages)throw Error('frames');
 const frames=[];
 for(let i=0;i<pages;i++){
 let p=sharp(raw.data.subarray(i*frameBytes,(i+1)*frameBytes),{raw:{width,height:h,channels:4}}).resize(512,512,{fit:'contain',background:transparent});
 if(m[1]==='espelho')p=p.flop();if(m[1]==='cinza')p=p.grayscale();
 let b=await p.png().toBuffer();
 if(m[1]==='borda')b=await sharp(b).composite([{input:svg(512,512,'<rect x="9" y="9" width="494" height="494" rx="24" stroke="#b49be9" stroke-width="16" fill="none"/>')}]).png().toBuffer();
 frames.push(await sharp(b).ensureAlpha().raw().toBuffer());
 }
 // libvips encodes a vertically stacked sequence using pageHeight.
 const stacked=Buffer.concat(frames);
 for(const quality of [55,35,20]){const sticker=await sharp(stacked,{raw:{width:512,height:512*pages,channels:4,pageHeight:512},limitInputPixels:8000000}).webp({quality,effort:2,loop:0,delay}).toBuffer();
 const check=await sharp(sticker,{animated:true}).metadata();if(check.pages===pages&&check.pageHeight===512&&sticker.length<=450000)return {sticker};}
 throw Error('animation output');
}
export async function invitation9(arg,kind='convite9'){
 const p=split(arg,4);if(!p||p.length<3)throw Error('fields');const [t,title,sub,detail='']=p,[bg,panel,accent]=palette(t),ink=t==='minimal'?'#263e45':'#fff';
 const a=clean(title,44),b=clean(sub,85),c=clean(detail,110);if(!a||!b)throw Error('empty');
 const w=720,h=900;
 const body=rect(0,0,w,h,bg)+circle(70,70,155,panel)+circle(670,835,175,panel)+rect(40,70,640,760,panel,32)+rect(55,85,610,730,bg,26)+txt(360,148,kind==='convite9'?'VOCÊ ESTÁ CONVIDADO':'UMA MENSAGEM ESPECIAL',22,accent)+block(a,360,270,18,48,ink)+rect(275,420,170,4,accent,2)+block(b,360,490,31,27,ink)+block(c,360,655,34,24,ink)+txt(360,780,'ÍRIS • NEXUS STUDIO',17,accent);
 return {image:await sharp(svg(w,h,body)).png().toBuffer(),caption:'Nexus Studio • '+a};
}
export async function avatar9(arg){
 const p=split(arg,2);if(!p||p.length!==2)throw Error('fields');const [t,name]=p,[bg,panel,accent]=palette(t),a=clean(name,30);if(!a)throw Error('empty');const h=createHash('sha256').update(a).digest(),letters=a.split(' ').slice(0,2).map(s=>Array.from(s)[0].toUpperCase()).join('');
 const decor=Array.from({length:12},(_,i)=>circle(20+h[i]*1.8,20+h[i+12]*1.8,6+h[i+5]%20,panel)).join('');
 const art=svg(512,512,rect(0,0,512,512,bg,45)+decor+circle(256,256,167,accent)+circle(256,256,151,bg)+circle(256,256,128,panel)+txt(256,293,letters,104,accent)+txt(256,462,'NEXUS • AVATAR',18,accent));
 return {image:await sharp(art).png().toBuffer(),caption:'Avatar geométrico • '+a};
}
export async function montage9(input,arg){
 const p=split(arg,2);if(!p||!['polaroid','duplo','quadros'].includes(p[0]))throw Error('layout');const caption=clean(p[1]||'',50),bg='#252039',paper='#f4eee3',parts=[];
 const mode=p[0],boxes=mode==='polaroid'?[[82,52,556,520]]:mode==='duplo'?[[36,92,314,480],[370,92,314,480]]:[[36,44,314,245],[370,44,314,245],[36,305,314,245],[370,305,314,245]];
 for(let i=0;i<boxes.length;i++){const [x,y,w,h]=boxes[i];let s=sharp(input,{limitInputPixels:12000000}).rotate().resize(w-20,h-20,{fit:'cover'});if(i===1)s=s.grayscale();if(i===2)s=s.tint('#aa8cca');if(i===3)s=s.modulate({saturation:1.4});parts.push({input:await s.png().toBuffer(),left:x+10,top:y+10});}
 const base=svg(720,700,rect(0,0,720,700,bg)+boxes.map(([x,y,w,h])=>rect(x,y,w,h,paper,8)).join('')+block(caption||'NEXUS STUDIO',360,620,30,25,'#fff'));
 return {image:await sharp(base).composite(parts).jpeg({quality:85}).toBuffer(),caption:'Montagem '+mode+' • mesma foto, efeitos diferentes.'};
}
export async function convert9(input,arg){
 const m=/^(png|jpg|webp)(?: (25|50|75|90))?$/.exec(arg);if(!m)throw Error('format');
 let s=sharp(input,{limitInputPixels:12000000}).rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true});const q=Number(m[2]||75);
 if(m[1]==='jpg')s=s.flatten({background:'#fff'}).jpeg({quality:q});else if(m[1]==='webp')s=s.webp({quality:q});else s=s.png({compressionLevel:9,palette:!!m[2],quality:q});
 const document=await s.toBuffer();if(document.length>5*MB)throw Error('output');
 return {document,mimetype:m[1]==='jpg'?'image/jpeg':'image/'+m[1],fileName:'nexus.'+m[1],caption:'Nexus • conversão '+m[1].toUpperCase()};
}
export function compressText9(data){if(data.length>MB||data.includes(0))throw Error('text');const text=new TextDecoder('utf-8',{fatal:true}).decode(data);if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))throw Error('text');const document=gzipSync(data,{level:9});return {document,mimetype:'application/gzip',fileName:'nexus.txt.gz',caption:'Texto compactado • '+data.length+' → '+document.length+' bytes.'};}
function pdfPages(images){
 const stream=(dict,b)=>Buffer.concat([Buffer.from('<< '+dict+' /Length '+b.length+' >>\nstream\n'),b,Buffer.from('\nendstream')]);
 const objs=[Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),Buffer.from('<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')];
 for(const [i,data] of images.entries()){const n=3+i*3;objs.push(Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Resources << /XObject << /Im '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>'),stream('/Type /XObject /Subtype /Image /Width 960 /Height 540 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',data),stream('',Buffer.from('q 960 0 0 540 0 0 cm /Im Do Q\n')));}
 const parts=[Buffer.from('%PDF-1.4\n')],offsets=[];let len=parts[0].length;for(const [i,o] of objs.entries()){offsets.push(len);const b=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),o,Buffer.from('\nendobj\n')]);parts.push(b);len+=b.length;}
 parts.push(Buffer.from('xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+len+'\n%%EOF\n'));return Buffer.concat(parts);
}
export async function slides9(arg){
 const p=split(arg,5);if(!p||p.length<2)throw Error('slides');const [t,...slides]=p,[bg,panel,accent]=palette(t),ink=t==='minimal'?'#263e45':'#fff',images=[];
 for(const [i,s] of slides.entries()){const n=s.indexOf('~');if(n<1)throw Error('fields');const title=clean(s.slice(0,n),48),body=clean(s.slice(n+1),190);if(!title||!body)throw Error('empty');
 const art=svg(960,540,rect(0,0,960,540,bg)+rect(0,0,22,540,accent)+rect(62,50,836,120,panel,20)+block(title,94,103,34,36,ink,'start',42)+block(body,94,236,53,26,ink,'start',40)+txt(94,500,'NEXUS STUDIO',17,accent,'start')+txt(882,500,(i+1)+' / '+slides.length,17,accent,'end'));
 images.push(await sharp(art).flatten({background:bg}).jpeg({quality:85}).toBuffer());}
 return {document:pdfPages(images),mimetype:'application/pdf',fileName:'nexus-apresentacao.pdf',caption:'Apresentação PDF • '+images.length+' slides. Para editar, reenvie o comando com o novo texto.'};
}
async function download(msg,b,kind,mimes,max,allowOwnReply=false){
 let m=msg?.message?.[kind+'Message'];if(!m&&allowOwnReply){const ctx=msg?.message?.extendedTextMessage?.contextInfo,who=unoRoute(msg?.key?.participant);if(who&&who===unoRoute(ctx?.participant)&&ctx?.stanzaId&&!ctx.expiration&&(!ctx.remoteJid||ctx.remoteJid===msg.key.remoteJid))m=ctx.quotedMessage?.[kind+'Message'];}
 if(!m||m.viewOnce||m.contextInfo?.expiration||!mimes.includes(m.mimetype)||Number(m.fileLength||0)>max)throw Error('media');
 if(m.url){const u=new URL(m.url);if(u.protocol!=='https:'||u.username||u.password||u.port||!(u.hostname==='whatsapp.net'||u.hostname.endsWith('.whatsapp.net')))throw Error('url');}
 const st=await b.downloadContentFromMessage(m,kind),parts=[];let len=0;for await(const part of st){len+=part.length;if(len>max){st.destroy?.();throw Error('size');}parts.push(part);}return Buffer.concat(parts);
}
const guide='NEXUS STUDIO • :studio9\nImagem autorizada na legenda:\n:fig3d neon | festa | oceano | minimal (efeito de moldura 3D)\n:montagem9 quadros | legenda (polaroid, duplo, quadros)\n:converter9 jpg 75 | png | webp 50\nGIF/WebP como documento ou resposta à própria figurinha: :figanim9 espelho | cinza | borda | velocidade 2\nTexto .txt como documento: :compactar9\n:avatar9 neon | Nome\n:convite9 festa | Título | Data | Detalhes\n:cartao9 oceano | Título | Mensagem | Complemento\n:slides9 minimal | Título ~ Texto | Outro título ~ Texto (1 a 4 slides PDF)';
export async function studioFeature9(msg,b,name,arg){
 try{if(name==='studio9')return guide;if(name==='convite9'||name==='cartao9')return await invitation9(arg,name);if(name==='avatar9')return await avatar9(arg);if(name==='slides9')return await slides9(arg);
 if(name==='figanim9'){const kind=msg?.message?.documentMessage?'document':'sticker';const input=await download(msg,b,kind,['image/gif','image/webp'],2*MB,true);return await animate9(input,arg);}
 if(name==='compactar9')return compressText9(await download(msg,b,'document',['text/plain'],MB));
 const image=await directFunImage(msg,b);if(name==='fig3d')return await sticker3d9(image,arg);if(name==='montagem9')return await montage9(image,arg);if(name==='converter9')return await convert9(image,arg);
 }catch{return 'Não consegui concluir. Confira os formatos, limites e exemplos em :studio9. Use somente mídia própria ou autorizada.';}return null;
}
