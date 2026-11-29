import {readFile} from 'node:fs/promises';
const root=new URL('./play-web/',import.meta.url),cookie='__Host-iris_play';
const files={'/play':['index.html','text/html; charset=utf-8'],'/play/app.js':['app.js','text/javascript; charset=utf-8'],'/play/style.css':['style.css','text/css; charset=utf-8']};
function origin(){return new URL(process.env.RENDER_EXTERNAL_URL||'https://iris-cloud-oqit.onrender.com').origin;}
const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
const tokenOf=req=>String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
const setCookie=(res,token='')=>res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(token?1800:0));
async function read(req){if(!String(req.headers['content-type']||'').startsWith('application/json'))throw Error('type');const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>1024)throw Error('size');chunks.push(c);}const v=JSON.parse(Buffer.concat(chunks).toString());if(!v||Array.isArray(v)||typeof v!=='object')throw Error('body');return v;}
export function makePlay9(supervisor,{clock=Date.now,siteOrigin=origin()}={}){
 const rates=new Map();
 function gate(key,max,ms){const n=clock();let r=rates.get(key);if(!r||r.until<=n)r={count:0,until:n+ms};if(r.count>=max)return false;r.count++;rates.set(key,r);while(rates.size>512)rates.delete(rates.keys().next().value);return true;}
 return async(req,res)=>{
 const path=(req.url||'').split('?')[0];if(!Object.hasOwn(files,path)&&path!=='/play/api')return false;
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
 try{
 if(Object.hasOwn(files,path)){if(!['GET','HEAD'].includes(req.method)){json(res,405,{error:'Método inválido.'});return true;}const [file,type]=files[path];res.writeHead(200,{'Content-Type':type});res.end(req.method==='HEAD'?undefined:await readFile(new URL(file,root)));return true;}
 if(req.method!=='POST'||req.headers.origin!==siteOrigin||req.headers['x-iris-request']!=='1'){json(res,403,{error:'Origem inválida.'});return true;}
 const v=await read(req);if(!['claim','view','create','join','start','move','resign','legacy','logout'].includes(v.action)){json(res,400,{error:'Ação inválida.'});return true;}
 if(!gate('all',180,60000)){json(res,429,{error:'Portal ocupado.'});return true;}
 let input={_web9:true,action:v.action};
 if(v.action==='claim'){if(typeof v.code!=='string'||!/^[a-f0-9]{24}$/.test(v.code)||!gate('claim',20,60000)){json(res,400,{error:'Código inválido ou limite temporário.'});return true;}input.code=v.code;}
 else{const token=tokenOf(req);if(!/^[a-f0-9]{64}$/.test(token)){json(res,401,{error:'Peça :web9 no grupo.'});return true;}if(!gate(token,40,60000)){json(res,429,{error:'Aguarde antes de atualizar.'});return true;}input.token=token;}
 if(v.action==='create'){input.game=v.game;input.bot=v.bot;input.seconds=v.seconds;input.level=v.level;input.coop=v.coop;}
 if(['join','start','move','resign'].includes(v.action))input.room=v.room;
 if(v.action==='resign')input.confirm=v.confirm===true;
 if(v.action==='legacy'){input.game=v.game;input.arg=v.arg;input.version=v.version;}
 if(v.action==='move'){input.move=v.move;input.version=v.version;}
 const r=await supervisor.managerPro(input);
 if(v.action==='claim'&&r.status===200){if(!/^[a-f0-9]{64}$/.test(r.value?.token||'')){json(res,503,{error:'Portal indisponível.'});return true;}setCookie(res,r.value.token);json(res,200,{ok:true});return true;}
 if(v.action==='logout'||r.status===401)setCookie(res);
 json(res,r.status,r.value);return true;
 }catch{if(!res.headersSent)json(res,503,{error:'Portal indisponível. Tente novamente.'});else res.end();return true;}
 };
}
