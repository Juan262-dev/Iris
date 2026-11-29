import { startHeadlessBot } from './bot.js';
import { runtimeStatus,setRuntime } from './runtimeStatus.js';
const sendPairing=(type,code)=>{if(process.connected)try{process.send({type,code});}catch{}};
const life={stopping:false,relink:process.argv.includes('--relink'),onPairingCode:code=>sendPairing('pairing-code',code),onPairingClear:()=>sendPairing('pairing-clear'),onPairingError:()=>sendPairing('pairing-error')};let stopping=false;
let lastCpu=process.cpuUsage(),lastTime=process.hrtime.bigint();
function report(){const d=runtimeStatus(),cpu=process.cpuUsage(lastCpu),t=process.hrtime.bigint(),elapsed=Number(t-lastTime)/1000,cpuPercent=Math.round(Math.max(0,Math.min(1000,100*(cpu.user+cpu.system)/Math.max(1,elapsed))));lastCpu=process.cpuUsage();lastTime=t;if(process.connected)try{process.send({type:'status',status:d.whatsapp,storage:d.storage,memory:Math.round(process.memoryUsage().rss/1048576),cpuPercent,diagnostics:Object.fromEntries(['media','commands','processed','errors','dropped','slow'].map(k=>[k,d[k]]))});}catch{}}
const tick=setInterval(report,2000);tick.unref();
const startup=startHeadlessBot(0,life);const proJobs=new Set();
async function stop(){if(stopping)return;stopping=true;life.stopping=true;try{await startup;await Promise.allSettled([...proJobs]);await life.stop?.();}catch{console.error('Iris worker: graceful shutdown failed');}finally{clearInterval(tick);process.exit(0);}}
let worldPending=0,proPending=0;
process.on('message',m=>{
 if(m?.type==='stop'){void stop();return;}
 if(m?.type==='manager-pro'&&Number.isSafeInteger(m.id)){
 const send=result=>{if(process.connected)try{process.send({type:'manager-pro-result',id:m.id,result});}catch{}};
 if(stopping||!life.managerPro||proPending>=2){send({status:503,value:{error:'Painel ocupado.'}});return;}
 proPending++;const job=Promise.resolve().then(()=>life.managerPro(m.input)).then(send,()=>send({status:503,value:{error:'Não foi possível concluir.'}})).finally(()=>{proPending--;proJobs.delete(job);});proJobs.add(job);return;
 }
 if(m?.type!=='world'||!Number.isSafeInteger(m.id))return;
 const send=result=>{if(process.connected)try{process.send({type:'world-result',id:m.id,result});}catch{}};
 if(stopping||!life.world||worldPending>=16){send({status:503});return;}
 worldPending++;
 Promise.resolve().then(()=>life.world(m.input)).then(send,()=>send({status:503})).finally(()=>worldPending--);
});
process.on('SIGTERM',()=>void stop());
process.on('disconnect',()=>void stop());
try{await startup;report();}catch{setRuntime('whatsapp','erro de inicialização');report();process.exit(1);}
