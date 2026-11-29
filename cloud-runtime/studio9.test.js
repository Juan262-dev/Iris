import assert from 'node:assert/strict';
import sharp from 'sharp';
import {gunzipSync} from 'node:zlib';
import {parseExtra} from './features.js';
import {studio9Names,studioFeature9,sticker3d9,animate9,invitation9,avatar9,montage9,convert9,compressText9,slides9} from './studio9.js';
const src=await sharp({create:{width:100,height:140,channels:3,background:'#449b8b'}}).png().toBuffer();
for(const k of studio9Names)assert.equal(parseExtra(':'+k,true).name,k);
for(const t of ['neon','festa','oceano','minimal']){const s=await sticker3d9(src,t),m=await sharp(s.sticker).metadata();assert.equal(m.width,512);assert.equal(m.height,512);assert.ok(s.sticker.length<=450000);assert.equal((await sharp((await invitation9(t+' | Aniversário | 20 de dezembro | Venha celebrar')).image).metadata()).height,900);}
await assert.rejects(sticker3d9(src,'invalid'));
const gif=Buffer.from('R0lGODlhEAAQAIEAAP8AAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQAFAAAACwAAAAAEAAQAAAIHQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFgQEBACH5BAEUAAEALAAAAAAQABAAgQAA/wAAAAAAAAAAAAgdAAEIHEiwoMGDCBMqXMiwocOHECNKnEixosWBAQEAOw==','base64');
for(const mode of ['espelho','cinza','borda','velocidade 2']){const s=await animate9(gif,mode);const m=await sharp(s.sticker,{animated:true}).metadata();assert.equal(m.pages,2);assert.equal(m.pageHeight,512);assert.ok(s.sticker.length<=450000);}
await assert.rejects(animate9(src,'cinza'));
await assert.rejects(animate9(gif,'velocidade 5'));
assert.deepEqual((await avatar9('neon | Nexus')).image,(await avatar9('neon | Nexus')).image);
for(const t of ['polaroid','duplo','quadros'])assert.equal((await sharp((await montage9(src,t+' | amigos')).image).metadata()).width,720);
for(const [f,expected] of [['jpg 75','jpeg'],['png 50','png'],['webp 50','webp']]){const v=await convert9(src,f);assert.equal((await sharp(v.document).metadata()).format,expected);}
const data=Buffer.from('Texto original de teste. '.repeat(100));const zipped=compressText9(data);assert.deepEqual(gunzipSync(zipped.document),data);assert.ok(zipped.document.length<data.length);assert.throws(()=>compressText9(Buffer.from([0,1,2])));
const pdf=await slides9('minimal | Ciência ~ Primeiro texto | Revisão ~ Segundo texto');assert.equal(pdf.document.toString('ascii',0,8),'%PDF-1.4');assert.ok(pdf.document.includes(Buffer.from('/Count 2')));const tail=pdf.document.toString('latin1');const off=Number(/startxref\n(\d+)/.exec(tail)[1]);assert.equal(tail.slice(off,off+4),'xref');assert.ok(tail.endsWith('%%EOF\n'));await assert.rejects(slides9('minimal | inválido'));
let called=0;const fake={downloadContentFromMessage:async()=>{called++;return (async function*(){yield data;})();}};
const msg={message:{documentMessage:{mimetype:'text/plain',fileLength:data.length}}};assert.ok((await studioFeature9(msg,fake,'compactar9','')).document);assert.equal(called,1);
assert.equal(typeof await studioFeature9({message:{documentMessage:{mimetype:'text/plain',fileLength:2000000}}},fake,'compactar9',''),'string');assert.equal(called,1);
assert.equal(typeof await studioFeature9({message:{documentMessage:{mimetype:'text/plain',url:'https://example.com/a'}}},fake,'compactar9',''),'string');assert.equal(called,1);
assert.equal(typeof await studioFeature9({key:{participant:'5511999990000@s.whatsapp.net'},message:{extendedTextMessage:{contextInfo:{participant:'5511999990001@s.whatsapp.net',stanzaId:'x',quotedMessage:{stickerMessage:{mimetype:'image/webp'}}}}}},fake,'figanim9','cinza'),'string');assert.equal(called,1);
console.log('Iris: Nexus Studio 3D frame, animation edits, invitations, avatars, layouts, format conversion, gzip, multi-page PDF and media privacy tests passed');
