import {webSessions9} from './webGaming9.js';
import {studio9Names,studioFeature9} from './studio9.js';
import {groupRef8} from './managerPro8.js';
import {studio8Names,studioFeature8} from './studio8.js';
import {privateQuotes8,privateGames8} from './privateQuotes8.js';
import {inboundMessage,acceptUpsert} from './inbound7.js';
import {makeGameQuotes} from './gameQuotes7.js';
import {stopForm,gameNotice,visualGameResponse} from './gameVisual.js';
import {gameCatalog} from './gameHub.js';
import {makeStopTickets,formatStopAnswers,stopPrompt,stopSelfRoutes,stopSelfRecipient,stopPrivateCandidate} from './stopPrivate.js';
// Experimental headless connection test, not the full Iris command engine.
import * as baileys from '@whiskeysockets/baileys';
import { useCloudAuthState } from '../lib/Initialize/cloudAuth.js';
import { decideCommand, loadChatSettings } from './chatSettings.js';
import { parseExtra, makeFeatures } from './features.js';
import { infinityMedia } from './infinity.js';
import { privateWorldRecipient } from './worldPersistent.js';
import sharp from 'sharp';
import { makeTextSticker } from './sticker.js';
import { stickerCommand, sendSoundSticker } from './stickerCommands.js';
import { makeMeme } from './advancedMedia.js';
import { makeLimiter } from './extras.js';
import { isChessMove } from './persistentChess.js';
import { shortActivity } from './community.js';
import { megaShort } from './megaGames.js';
import { short3 } from './games3.js';
import { media3,media3Names } from './media3.js';
import { originalMedia,searchOriginal,tts } from './originalCompat.js';
import { ownProfileImage } from './profileCard.js';
import { funMediaNames,runFunMedia,directFunImage } from './funMedia.js';
import { media4,mediaFeature4 } from './media4.js';
import { media5,mediaFeature5 } from './media5.js';
import { settings,request } from '../lib/Initialize/cloudStorage.js';
import { unoRoute,dispatchUno } from './unoVisual.js';
import { studioCommand,studioNames } from './studio.js';
import { convertMedia,converterNames } from './converters.js';
import { setRuntime,makeJobQueue,reconnectDelay,incrementRuntime } from './runtimeStatus.js';

export async function startHeadlessBot(restartCount = 0, lifecycle = { stopping:false }) {
    if (lifecycle.stopping || process.env.IRIS_BOT_ENABLED !== 'true') return;
    // Bound libvips cache and parallelism for small hosted instances.
    sharp.cache({memory:24,files:0,items:40});sharp.concurrency(2);
    const makeSocket = baileys.makeWASocket || baileys.default;
    if (typeof makeSocket !== 'function') throw new Error('Baileys socket export unavailable');
    const chats = await loadChatSettings();
    const features = makeFeatures({authorizedGroups:()=>chats.list().filter(jid=>chats.has(jid))});
    const stopTickets=makeStopTickets();
    const gameQuotes=makeGameQuotes();
    const privateQuotes=privateQuotes8();
    setRuntime('whatsapp','conectando');
    const mediaQueue=makeJobQueue({onChange:n=>setRuntime('media',n)});
    const mediaNames=new Set(['s','figurinha','slonga','som','texto','meme',...converterNames,...studioNames,...media3Names,...originalMedia,...funMediaNames,...media4,...media5,...studio8Names,...studio9Names,...infinityMedia]);
    let openedAt=0;
    const relink=lifecycle.relink===true;
    lifecycle.relink=false;
    const auth = await useCloudAuthState('0', baileys,{relink});
    const pairingNumber = relink?auth.pairingNumber:lifecycle.localPrivate ? (lifecycle.pairingNumber || '') : (process.env.IRIS_PAIRING_PHONE || '');
    console.log('Iris: stored device registration: ' + (auth.state.creds.registered === true ? 'registered' : 'not_registered'));
    if (process.env.IRIS_DIAGNOSTIC_ONLY === 'true') return;
    if (!auth.state.creds.registered && (!/^\d{8,15}$/.test(pairingNumber) || (!relink&&process.env.IRIS_ALLOW_PAIRING !== 'true'))) {
        console.log('Iris: initial pairing is not enabled.');
        return;
    }
    const quiet = { level: 'silent', trace(){}, debug(){}, info(){}, warn(){}, error(){}, fatal(){}, child(){return this;} };
    const sock = makeSocket({
        auth: auth.state,
        logger: quiet,
        syncFullHistory: false,
        markOnlineOnConnect: false,
        defaultQueryTimeoutMs: 15000,
        getMessage: async () => undefined,
    });
    let pending = false;
    let closed = false;
    const worldRecipient=async({jid,route})=>{
        if(closed||lifecycle.stopping||!chats.has(jid)||!route)return null;
        const meta=await sock.groupMetadata(jid);
        return !closed&&chats.has(jid)?privateWorldRecipient(meta.participants,route,unoRoute):null;
    };
    const ownStopRoutes=()=>stopSelfRoutes(sock.user,auth.state.creds.me,unoRoute);
    const stopCandidate=msg=>stopPrivateCandidate({fromMe:msg.key?.fromMe===true,jid:msg.key?.remoteJid,message:msg.message,plain:msg.message?.conversation||msg.message?.extendedTextMessage?.text||'',tickets:stopTickets,selfRoutes:ownStopRoutes(),normalize:unoRoute});
    lifecycle.world=()=>({status:410});
    const webSessions=webSessions9();
    const webAllowed=jid=>!closed&&!lifecycle.stopping&&chats.has(jid);
    const webCheck=async identity=>webAllowed(identity.jid)&&(!identity.owner||ownStopRoutes().includes(identity.recipient))&&await worldRecipient({jid:identity.jid,route:identity.recipient})===identity.recipient;
    lifecycle.managerPro=async input=>{
        if(closed||lifecycle.stopping)return {status:503,value:{error:'Sessão indisponível.'}};
        if(input?._web9===true){
            if(input.action==='claim'){const token=webSessions.claim(input.code);return token?{status:200,value:{token}}:{status:401,value:{error:'Código inválido ou expirado.'}};}
            if(input.action==='logout'){webSessions.logout(input.token);return {status:200,value:{ok:true}};}
            const identity=webSessions.get(input.token);if(!identity||!await webCheck(identity)){webSessions.logout(input.token);return {status:401,value:{error:'Acesso expirado. Peça :web9 novamente.'}};}
            return features.webGaming({...identity,sock,msg:{key:{participant:identity.actor}},input,authorized:()=>webAllowed(identity.jid)&&webSessions.get(input.token)===identity});
        }
        const groups=chats.list().filter(jid=>chats.has(jid)).slice(0,100);
        if(input?.action==='list')return {status:200,value:{groups:groups.map(jid=>({ref:groupRef8(jid),label:'Grupo '+groupRef8(jid).slice(0,6)})),limited:chats.list().length>100}};
        const jid=groups.find(j=>groupRef8(j)===input?.group);
        if(!jid||!chats.has(jid))return {status:404,value:{error:'Grupo não autorizado ou referência expirada.'}};
        return features.managerPro({jid,input,authorized:()=>!closed&&!lifecycle.stopping&&chats.has(jid)});
    };
    const seen = new Set();
    const allowCommand = makeLimiter();
    let commandQueue = Promise.resolve();
    let scheduleTimer=null;
    let scheduleMinute='';
    let scheduleWork=null;
    let dbTimer=null,dbWork=null;
    const dbTick=()=>{if(closed||dbWork)return;dbWork=request(settings('iris-health-probe-v4'),'GET').then(()=>setRuntime('storage','ok')).catch(()=>{setRuntime('storage','indisponível');console.error('Iris: periodic storage probe failed');}).finally(()=>{dbWork=null;});};
    const scheduleTick=()=>{
        const stamp=new Date().toISOString().slice(0,16);
        if(closed||scheduleWork||stamp===scheduleMinute)return;
        scheduleMinute=stamp;
        scheduleWork=(async()=>{
            for(const jid of chats.list()){
                if(closed||!chats.has(jid))continue;
                try{const result=await features.tickAll({jid,now:Date.now()});
                    if(result.action&&!closed&&chats.has(jid))await sock.groupSettingUpdate(jid,result.action);
                    if(result.stop&&!closed&&chats.has(jid))await sock.sendMessage(jid,await gameNotice('STOP',result.stop).catch(()=>({text:result.stop})));
                    for(const notice of result.notices){if(!closed&&chats.has(jid))await sock.sendMessage(jid,notice.content);}
                    for(const text of result.eventNotices||[]){if(!closed&&chats.has(jid))await sock.sendMessage(jid,{text}).catch(()=>console.error('Iris: event reminder delivery failed'));}
                }catch{console.error('Iris: scheduled group update failed');}
            }
        })().catch(()=>console.error('Iris: schedule tick failed')).finally(()=>{scheduleWork=null;});
    };
    lifecycle.stop=async()=>{
        lifecycle.stopping=true;closed=true;
        if(scheduleTimer){clearInterval(scheduleTimer);scheduleTimer=null;}
        if(dbTimer){clearInterval(dbTimer);dbTimer=null;}
        try{await commandQueue;if(scheduleWork)await scheduleWork;await mediaQueue.idle();if(dbWork)await dbWork;await auth.saveCreds();}
        finally{try{sock.end(new Error('Manager shutdown'));}catch{}setRuntime('whatsapp','desativado');}
    };
    if(lifecycle.stopping){await lifecycle.stop();return;}
    sock.ev.on('creds.update', () => auth.saveCreds().catch(() => { process.exit(1); }));
    sock.ev.on('connection.update', async update => {
        if (closed) return;
        if (update.connection === 'open') {
            lifecycle.onPairingClear?.();
            openedAt=Date.now();
            setRuntime('whatsapp','conectado');
            if(!scheduleTimer){scheduleTimer=setInterval(scheduleTick,30000);scheduleTimer.unref?.();}
            if(!dbTimer){dbTick();dbTimer=setInterval(dbTick,180000);dbTimer.unref?.();}
            console.log('Iris: WhatsApp connected');
        }
        if (update.connection === 'close') {
            lifecycle.onPairingClear?.();
            closed = true;
            if(dbTimer){clearInterval(dbTimer);dbTimer=null;}
            if(scheduleTimer){clearInterval(scheduleTimer);scheduleTimer=null;}
            // Reconnect only for the expected registration restart, not for account restrictions.
            const status = update.lastDisconnect?.error?.output?.statusCode ?? update.lastDisconnect?.error?.statusCode;
            const reason = Number.isInteger(status) && status >= 100 && status <= 999 ? String(status) : 'unknown';
            console.log('Iris: WhatsApp disconnected; status=' + reason + '; registered=' + (auth.state.creds.registered === true));
            const attempt=openedAt&&Date.now()-openedAt>300000?0:restartCount;
            const delay=reconnectDelay(status,attempt,auth.state.creds.registered===true);
            setRuntime('whatsapp',delay===null?'desconectado':'reconectando');
            if(delay!==null){
                try{
                    await commandQueue;
                    if(scheduleWork)await scheduleWork;
                    await mediaQueue.idle();
                    if(dbWork)await dbWork;
                    await auth.saveCreds();
                    console.log('Iris: bounded reconnect scheduled');
                    await new Promise(resolve=>setTimeout(resolve,delay));
                    if(!lifecycle.stopping)await startHeadlessBot(attempt+1,lifecycle);
                }catch{setRuntime('whatsapp','desconectado');console.error('Iris: bounded reconnect failed');}
                return;
            }
            console.log('Iris: check linked-device status before restarting.');
            return;
        }
        if (update.qr && !auth.state.creds.registered && !pending && (!(lifecycle.localPrivate||relink)||!lifecycle.pairingRequested) && (relink||process.env.IRIS_ALLOW_PAIRING === 'true')) {
            pending = true;
            if(lifecycle.localPrivate||relink)lifecycle.pairingRequested=true;
            try {
                const code = await sock.requestPairingCode(pairingNumber);
                // Never emit a local private pairing code to logs or the shared Manager.
                if(lifecycle.localPrivate||relink){lifecycle.pairingNumber='';if(!closed&&!lifecycle.stopping)lifecycle.onPairingCode?.(code);}
                else console.log('Iris: private device pairing code: '+code);
            } catch {
                if(lifecycle.localPrivate||relink){lifecycle.pairingNumber='';lifecycle.onPairingError?.();}
                console.error('Iris: pairing request failed; check the official linked-device screen.');
            }
        }
    });
    sock.ev.on('group-participants.update', event => {
        if(closed||!event?.id?.endsWith('@g.us')||!chats.has(event.id)||!['add','remove'].includes(event.action))return;
        const jid=event.id, action=event.action, count=event.participants?.length||0;
        commandQueue=commandQueue.then(async()=>{
            if(action==='remove'){stopTickets.revokeGroup(jid);gameQuotes.revoke(jid);privateQuotes.revoke(jid);webSessions.revoke(jid);}
            if(closed||!chats.has(jid))return;
            const message=await features.welcome({jid,action,count});
            if(message&&!closed&&chats.has(jid))await sock.sendMessage(jid,{text:message});
        }).catch(()=>console.error('Iris: welcome notification failed'));
    });
    async function deliver(jid,response,msg,game=null,actor=null){
        if(closed||!response||!chats.has(jid))return;
        if(response.unoDelivery){
            const payload=response.unoDelivery;
            const privateName=payload.game||game;
            if(privateGames8.has(privateName))for(const to of new Set((payload.private||[]).map(item=>unoRoute(item.to)).filter(Boolean)))privateQuotes.revoke(jid,privateName,to);
            const allowed=new Set();
            try{
                const meta=await sock.groupMetadata(jid);
                for(const p of meta.participants||[]){
                    for(const v of [p.id,p.lid,p.phoneNumber]){const route=unoRoute(v);if(route)allowed.add(route);}
                }
            }catch{console.error('Iris: UNO group membership verification failed');}
            const failed=await dispatchUno({payload,allowed,active:()=>!closed&&chats.has(jid),send:async(to,content)=>{const sent=await sock.sendMessage(to,content);const name=payload.game||game;const self=ownStopRoutes().includes(unoRoute(to));if(privateGames8.has(name)&&content.image){privateQuotes.bind({jid,recipient:to,messageId:sent?.key?.id,name,actor:self?getActor({key:{fromMe:true}}):unoRoute(to),owner:self,append:true});}return sent;}});
            if(closed||!chats.has(jid))return;
            const publicPart=payload.public;
            if(publicPart){const sent=await sock.sendMessage(jid,typeof publicPart==='string'?{text:publicPart}:publicPart,{quoted:msg});if(publicPart.image&&game)gameQuotes.bind(jid,sent?.key?.id,game,actor);}
            if(failed)await sock.sendMessage(jid,{text:'🌸 Algumas mãos não puderam ser enviadas no privado. O jogador pode usar '+(['truco9','canastra9','buraco9'].includes(payload.game)?':'+payload.game+' pv ou :'+payload.game+' mao':payload.game==='rummimulti'?':rummimulti pv ou :rummimulti mao':payload.game==='naval'?':naval pv ou :naval mao':payload.game==='domino'?':domino pv ou :domino mao':':uno pv ou :uno mao')+'. Nenhuma peça ou carta será revelada no grupo.'},{quoted:msg});
            return;
        }
        if(response.soundSticker){
            try{await sendSoundSticker(sock,baileys,jid,response.soundSticker,msg);}
            catch{if(!closed&&chats.has(jid))await sock.sendMessage(jid,{text:'🌸 Não foi possível confirmar o envio com som. Use :s.'},{quoted:msg});}
        }else {const sent=await sock.sendMessage(jid,typeof response==='string'?{text:response}:response,{quoted:msg});if(response.image&&game)gameQuotes.bind(jid,sent?.key?.id,game,actor);}
    }
    const runFeature=(extra,jid,actor,msg,owner,privateReply=false)=>features({command:extra,jid,actor,sock,msg,owner,privateReply,rawName:msg.pushName||(owner?sock.user?.name:null),loadProfileAsset:kind=>ownProfileImage(msg,baileys,kind),funMedia:(m,name,arg)=>runFunMedia(m,baileys,name,arg),newMedia:(m,name,arg)=>mediaFeature4(m,baileys,name,arg),professionalMedia:(m,name,arg)=>studio9Names.includes(name)?studioFeature9(m,baileys,name,arg):studio8Names.includes(name)?studioFeature8(m,baileys,name,arg):mediaFeature5(m,baileys,name,arg),loadPackImage:()=>directFunImage(msg,baileys),sticker:(m,name,arg)=>stickerCommand(m,baileys,name,arg),textSticker:makeTextSticker,meme:(m,arg)=>makeMeme(m,arg,baileys),convert:(m,name)=>convertMedia(m,baileys,name),studio:(m,name,arg)=>studioCommand(m,baileys,name,arg),advancedMedia:(m,name,arg)=>media3(m,baileys,name,arg),original:async(m,name,arg)=>{try{return name==='tts'?await tts(arg):name==='renomear'?await studioCommand(m,baileys,name,arg):await searchOriginal(name,arg);}catch{return '🌸 Não foi possível concluir. Use um tema disponível ou texto de até 200 caracteres.';}},unoRoute:((privateGames8.has(extra.name)&&extra.arg.toLowerCase()==='pv')||(extra.name==='unobot'&&extra.arg==='novo')||(extra.name==='revanche'&&extra.arg==='unobot'))?unoRoute(owner?sock.user?.id:msg.key?.participant):null});
    const fresh=msg=>{
        const ts=Number(msg.messageTimestamp||0);
        return Number.isFinite(ts)&&Math.abs(Date.now()/1000-ts)<=120;
    };
    const remember=(jid,id)=>{
        const key=jid+':'+id;
        if(seen.has(key))return false;
        seen.add(key);if(seen.size>500)seen.delete(seen.values().next().value);
        return true;
    };
    const getActor=msg=>msg.key?.fromMe===true?(sock.user?.id||'owner').split(':')[0]+'@self':msg.key?.participant;
    let pingPending=0;
    let nextPingLog=0;
    let pendingBatches=0;
    sock.ev.on('messages.upsert', ({ messages, type }) => {
        if (closed || !['notify','append'].includes(type)) return;
        const normal=[];
        for(const raw of messages||[]){
            const msg=inboundMessage(raw);
            if(!acceptUpsert(type,msg,{enabled:chats.has(msg.key?.remoteJid),openedAt}))continue;
            const jid=msg.key?.remoteJid,id=msg.key?.id;
            const plain=msg.message?.conversation||msg.message?.extendedTextMessage?.text||'';
            if(!jid?.endsWith('@g.us')){if(fresh(msg)&&(stopCandidate(msg)||privateQuotes.resolve(msg,ownStopRoutes()))&&normal.length<30)normal.push(msg);continue;}
            if(String(plain).trim().toLowerCase()!==':ping'){
                const text=plain||msg.message?.imageMessage?.caption||msg.message?.documentMessage?.caption||msg.message?.videoMessage?.caption||'';
                const enabled=chats.has(jid),owner=msg.key?.fromMe===true;
                if(!fresh(msg)||(!decideCommand({jid,fromMe:owner,text,enabled})&&!(enabled&&(parseExtra(text,owner)||gameQuotes.resolve(jid,msg.message,getActor(msg))||isChessMove(plain)||shortActivity(plain)||short3(plain)||megaShort(plain)))))continue;
                if(normal.length<30)normal.push(msg);else incrementRuntime('dropped');
                continue;
            }
            if(!id||!fresh(msg)||!remember(jid,id))continue;
            const enabled=chats.has(jid),actor=getActor(msg);
            const log=Date.now()>=nextPingLog;
            if(log){nextPingLog=Date.now()+15000;console.log('Iris: ping received; group authorized='+enabled+'; event='+type+'; owner='+(msg.key?.fromMe===true));}
            if(!enabled||!actor||!allowCommand(jid,actor)||pingPending>=3)continue;
            pingPending++;
            Promise.resolve().then(()=>deliver(jid,'🌸 Íris — online!',msg))
                .then(()=>{if(log)console.log('Iris: ping delivery completed');})
                .catch(()=>console.error('Iris: ping delivery failed'))
                .finally(()=>{pingPending--;});
        }
        if(!normal.length)return;
        if(pendingBatches>=12){incrementRuntime('dropped');return;}
        pendingBatches++;setRuntime('commands',pendingBatches);
        commandQueue = commandQueue.then(async () => {
            for (const msg of normal) {
                if (closed) return;
                const jid = msg.key?.remoteJid;
                const id = msg.key?.id;
                if (!jid || !id || seen.has(jid + ':' + id)) continue;
                // Only fresh explicit commands or narrowly matched chess moves; never store chat contents.
                const ts = Number(msg.messageTimestamp || 0);
                if (!Number.isFinite(ts) || ts < Date.now() / 1000 - 120 || ts > Date.now() / 1000 + 120) continue;
                const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || msg.message?.imageMessage?.caption || msg.message?.documentMessage?.caption || msg.message?.videoMessage?.caption || '';
                if(!jid.endsWith('@g.us')){
                    const pv=privateQuotes.resolve(msg,ownStopRoutes());
                    if(pv&&!stopCandidate(msg)){
                        if(!remember(jid,id)||!allowCommand(jid,jid))continue;
                        try{
                            if(!chats.has(pv.jid)||pv.owner!==(msg.key?.fromMe===true)|| (pv.owner?!ownStopRoutes().includes(pv.recipient):await worldRecipient({jid:pv.jid,route:pv.recipient})!==pv.recipient)){privateQuotes.consume(pv);continue;}
                            // Preserve the original group actor, but do not forward private message content or quote to the group.
                            const source={key:{remoteJid:pv.jid,id:msg.key.id,participant:pv.owner?sock.user?.id:pv.actor,fromMe:pv.owner}};
                            const result=await runFeature({name:pv.name,arg:pv.arg},pv.jid,pv.actor,source,pv.owner,true);
                            if(typeof result==='string'){await sock.sendMessage(jid,{text:result},{quoted:msg});}
                            else if(result?.unoDelivery||result?.image){privateQuotes.consume(pv);await deliver(pv.jid,result,undefined,pv.name,pv.actor);}
                            incrementRuntime('processed');
                        }catch{await sock.sendMessage(jid,{text:'Não consegui concluir a jogada. Peça uma nova mão no grupo.'}).catch(()=>{});}
                        continue;
                    }
                    const answer=stopCandidate(msg);if(!answer||!remember(jid,id)||!allowCommand(jid,jid))continue;
                    try{const ticket=stopTickets.find(answer.code);if(!ticket||!chats.has(ticket.jid)||ticket.owner!==(msg.key?.fromMe===true)||(ticket.owner?(!ownStopRoutes().includes(unoRoute(jid))||!ownStopRoutes().includes(ticket.recipient)):await worldRecipient({jid:ticket.jid,route:unoRoute(jid)})!==ticket.recipient)){await sock.sendMessage(jid,{text:'Código inválido ou expirado. Peça :stop pv no grupo.'});continue;}
                        const formatted=answer.quoted?formatStopAnswers(answer.answer,ticket.categories):answer.answer;
                        if(formatted===null){await sock.sendMessage(jid,{text:'Responda à mensagem original com exatamente '+ticket.categories.length+' linhas, na ordem das categorias. Use - quando não souber.'},{quoted:msg});continue;}
                        const source={...msg,key:{...msg.key,participant:ticket.owner?sock.user?.id:ticket.actor,remoteJid:ticket.jid,fromMe:ticket.owner}};
                        const result=await runFeature({name:'stop',arg:'respostapv '+ticket.match+' '+ticket.round+' '+formatted},ticket.jid,ticket.actor,source,ticket.owner);
                        if(typeof result==='string'){if(result.startsWith('✅ Resposta registrada')){stopTickets.remove(answer.code);await sock.sendMessage(jid,{text:'✅ Resposta registrada no STOP.'});if(!closed&&chats.has(ticket.jid))await sock.sendMessage(ticket.jid,await gameNotice('STOP',result).catch(()=>({text:result})));}else await sock.sendMessage(jid,{text:result});}
                    }catch{await sock.sendMessage(jid,{text:'Não foi possível registrar. Tente novamente.'}).catch(()=>{});}
                    continue;
                }
                const action = decideCommand({ jid, fromMe: msg.key?.fromMe === true, text, enabled: chats.has(jid) });
                const owner = msg.key?.fromMe === true;
                const extra = chats.has(jid) && jid.endsWith('@g.us') ? (parseExtra(text, owner)||gameQuotes.resolve(jid,msg.message,getActor(msg))) : null;
                const plain = msg.message?.conversation || msg.message?.extendedTextMessage?.text || '';
                const shortMove = !action && !extra && chats.has(jid) && jid.endsWith('@g.us') && isChessMove(plain);
                const activity=!action&&!extra&&chats.has(jid)&&jid.endsWith('@g.us')?(shortActivity(plain)||short3(plain)||megaShort(plain)):null;
                if (!action && !extra && !shortMove && !activity) continue;
                seen.add(jid + ':' + id);
                if (seen.size > 500) seen.delete(seen.values().next().value);
                const actor = owner ? (sock.user?.id || 'owner').split(':')[0] + '@self' : msg.key?.participant;
                if (action !== 'off' && action !== 'on' && (!actor || !allowCommand(jid,actor))) continue;
                let response;
                const commandStarted=Date.now();
                if (action === 'on') {
                    await chats.set(jid, true);
                    response = '🌸 Íris — bot ativado neste grupo. Respondo aos comandos iniciados por : e a respostas curtas de atividades ativas. Use somente com a autorização dos participantes. O responsável pode desativar com :off.';
                } else if (action === 'off') {
                    await chats.set(jid, false);
                    stopTickets.revokeGroup(jid);gameQuotes.revoke(jid);privateQuotes.revoke(jid);
                    response = '🌸 Íris — desativada neste grupo.';
                } else if (shortMove) {
                    try { response=await features.chessMove({jid,actor,arg:plain,sock,msg,owner}); if(!response&&activity?.name==='uno')response=await features.activity({jid,actor,command:activity,sock,msg,owner}); }
                    catch { console.error('Iris: chess shorthand processing failed'); }
                } else if (activity) {
                    try{response=await features.activity({jid,actor,command:activity,sock,msg,owner});}
                    catch{console.error('Iris: short activity processing failed');}
                } else if(extra?.name==='web9'){
                    if(extra.arg.toLowerCase()==='sair'){webSessions.revoke(jid,actor);response='Acesso ao portal encerrado.';}
                    else try{
                        const recipient=owner?stopSelfRecipient(ownStopRoutes()):await worldRecipient({jid,route:unoRoute(msg.key?.participant)})||await worldRecipient({jid,route:unoRoute(msg.key?.participantAlt)});
                        const identity={jid,actor,recipient,owner};
                        if(!recipient||!await webCheck(identity))response='Não consegui verificar seu privado.';
                        else {const check=await features.webGaming({...identity,sock,msg,input:{action:'view'},authorized:()=>webAllowed(jid)});
                        if(check.status!==200)response=check.value.error;
                        else {const code=webSessions.issue(identity);if(!code)response='Portal ocupado.';else try{await sock.sendMessage(recipient,{text:'Portal Nexus: https://iris-cloud-oqit.onrender.com/play\nSeu código individual (3 minutos, uso único): '+code+'\nNão compartilhe. Sessão de 30 minutos.'});response='Código enviado no privado. Abra o portal Nexus.';}catch{webSessions.revoke(jid,actor);response='Não consegui enviar o código no privado.';}}}
                    }catch{response='Portal indisponível.';}
                } else if(extra?.name==='stop'&&extra.arg.toLowerCase()==='pv'){
                    try{const result=await runFeature(extra,jid,actor,msg,owner);if(!result?.stopPrivate)response=result;else{
                        const recipient=owner?stopSelfRecipient(ownStopRoutes()):await worldRecipient({jid,route:unoRoute(msg.key?.participant)})||await worldRecipient({jid,route:unoRoute(msg.key?.participantAlt)});
                        const code=recipient?stopTickets.issue({jid,actor,recipient,owner,round:result.round,match:result.match,categories:result.categories}):null;
                        if(!code)response='Não consegui verificar o destinatário. Use :stop resposta no grupo.';
                        else try{const sent=await sock.sendMessage(recipient,await stopForm(result,stopPrompt(result)).catch(()=>({text:stopPrompt(result)})));if(!stopTickets.bind(code,sent?.key?.id))throw Error('missing stop message id');response=owner?'📩 Formulário enviado para a conversa com você mesmo (seu número). Responda à mensagem do STOP lá.':'📩 Formulário enviado no seu privado. Responda à mensagem da Íris.';}catch{stopTickets.remove(code);response='Não consegui enviar no privado. Use :stop pv novamente.';}
                    }}catch{response='STOP privado indisponível.';}
                } else if (extra&&mediaNames.has(extra.name)){
                    const accepted=mediaQueue.add(async()=>{
                        if(closed||!chats.has(jid))return;
                        try{await deliver(jid,await runFeature(extra,jid,actor,msg,owner),msg);}
                        catch{console.error('Iris: media job failed');await deliver(jid,'🌸 Não consegui processar a mídia.',msg);}
                    },()=>deliver(jid,'🌸 A fila demorou demais. Envie o comando novamente.',msg));
                    if(!accepted)response='🌸 Fila de mídia ocupada. Tente novamente em instantes.';
                    else continue;
                } else if (extra) {
                    try { if(privateGames8.has(extra.name)&&/^(novo|desafio|iniciar|sair)(?: |$)/.test(extra.arg))privateQuotes.revoke(jid,extra.name);if(extra.name==='torneiouno'&&/^(iniciar|cancelar)(?: |$)/.test(extra.arg))privateQuotes.revoke(jid,'uno');response = await runFeature(extra,jid,actor,msg,owner); }
                    catch { response = '🌸 Não foi possível executar este comando. Tente novamente.'; incrementRuntime('errors');console.error('Iris: individual command failed'); }
                }
                if(!closed&&response){
                    try{
                        if(action==='off')await sock.sendMessage(jid,{text:response},{quoted:msg});
                        else {const game=extra?.name||(shortMove?'xadrez':activity?.name);const key=game==='resposta'?'quiz':game;const title=key==='jogos'?'Central de jogos':Object.hasOwn(gameCatalog,key||'')?gameCatalog[key][0]:null;if(title&&typeof response==='string')response=await visualGameResponse(key,title,response).catch(()=>response);await deliver(jid,response,msg,key,actor);}
                    }catch{incrementRuntime('errors');console.error('Iris: individual response delivery failed');}
                }
                incrementRuntime('processed');if(Date.now()-commandStarted>10000)incrementRuntime('slow');
            }
        }).catch(() => {incrementRuntime('errors');console.error('Iris: command processing failed; check storage and connection.');}).finally(()=>{pendingBatches--;setRuntime('commands',pendingBatches);});
    });
}
