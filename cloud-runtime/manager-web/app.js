'use strict';
const $=id=>document.getElementById(id);
let pro=null,proOrder=[];
let me=null,data=null,security=null,selected=null,busy=false,page='overview',pendingFactor=null,recoveryToken=null;
const titles={overview:'Visão geral',bots:'Meus bots',configuration:'Personalização',groups:'Grupos',commands:'Comandos',connect:'Conexões',security:'Segurança',admin:'Administração'};
const modules=['geral','estudos','jogos','midia','economia','diversao'];
const show=t=>{$('notice').textContent=t||'';};
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;}
function button(text,fn,cls='secondary'){const n=el('button',text,cls);n.type='button';n.addEventListener('click',fn);return n;}
async function api(name,body){const r=await fetch('/manager/api/'+name,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json','X-Iris-Request':'1'},credentials:'same-origin',cache:'no-store',body:body===undefined?undefined:JSON.stringify(body)});let v;try{v=await r.json();}catch{throw Error('Servidor indisponível.');}if(!r.ok){const e=Error(v.error||v.message||'Não foi possível concluir.');e.status=r.status;throw e;}return v;}
async function act(fn){if(busy)return;busy=true;document.body.classList.add('busy');try{await fn();}catch(e){show(e.message);if(e.status===401)await refresh(true);}finally{busy=false;document.body.classList.remove('busy');}}
function mode(which){if(which!=='dash'){$('pairing-code').textContent='';pro=null;proOrder=[];$('pro-form').hidden=true;$('nexus-group').hidden=true;$('pro-group').replaceChildren();$('pro-live').hidden=true;}for(const [id,on] of [['auth',which==='auth'],['auth-intro',which!=='dash'],['dashboard',which==='dash'],['reset',which==='reset'],['mfa-gate',which==='mfa'],['logout',which==='dash'||which==='mfa']])$(id).hidden=!on;}
function activeBot(){return data?.bots.find(b=>b.id===selected)||null;}
function selectPage(name){if(!Object.hasOwn(titles,name)||name==='admin'&&!me?.admin)return;page=name;for(const k of Object.keys(titles))$('page-'+k).hidden=k!==name;for(const b of document.querySelectorAll('[data-page]')){b.classList.toggle('active',b.dataset.page===name);b.setAttribute('aria-current',b.dataset.page===name?'page':'false');}$('page-title').textContent=titles[name];if(name==='admin')act(loadAdmin);}
function setSelected(id){selected=id;renderSettings();}
function check(parent,label,key,checked){const row=el('label',undefined,'switch-row'),input=el('input');input.type='checkbox';input.dataset.key=key;input.checked=checked;row.append(el('span',label),input);parent.append(row);}
function getChecks(id){return Object.fromEntries([...$(id).querySelectorAll('input[type=checkbox]')].map(x=>[x.dataset.key,x.checked]));}
function updatePreview(){const b=activeBot();if(!b){$('preview-title').textContent='Crie um bot';$('preview-text').textContent='';$('preview-commands').textContent='';return;}const checked=getChecks('command-list');$('preview-title').textContent=b.display_name;$('preview-text').textContent=b.greeting||'Bem-vindo ao menu!';$('preview-commands').textContent=Object.entries(data.catalog).map(([k,names])=>[k.toUpperCase(),names.filter(n=>checked[n]!==false).map(n=>b.prefix+n).join('  ')]).filter(([,s])=>s).map(([k,s])=>k+'\n'+s).join('\n\n');}
function filterCommands(){const term=$('command-filter').value.trim().toLowerCase();for(const block of $('command-list').children){let n=0;for(const row of block.querySelectorAll('.switch-row')){row.hidden=!!term&&!row.textContent.toLowerCase().includes(term);if(!row.hidden)n++;}block.hidden=n===0;}}
function renderSettings(){
 const b=activeBot();for(const id of ['config-bot','group-bot','command-bot']){const s=$(id);s.replaceChildren();for(const x of data.bots){const o=el('option',x.display_name);o.value=x.id;s.append(o);}s.value=selected||'';}
 for(const id of ['config-form','group-form','command-form'])$(id).hidden=!b;
 $('group-list').replaceChildren();$('module-list').replaceChildren();$('command-list').replaceChildren();if(!b){updatePreview();return;}
 $('config-name').value=b.display_name;$('prefix').value=b.prefix;$('greeting').value=b.greeting||'';
 for(const k of modules)check($('module-list'),k,k,b.modules?.[k]!==false);
 for(const [category,items] of Object.entries(data.catalog)){const block=el('div',undefined,'command-section');block.append(el('h3',category));for(const k of items)check(block,b.prefix+k,k,b.commands?.[k]!==false);$('command-list').append(block);}
 for(const g of b.groups||[]){const row=el('div',undefined,'item-row');row.append(el('span',g),button('Remover',()=>act(()=>save({groups:b.groups.filter(x=>x!==g)}))));$('group-list').append(row);}
 if(!b.groups?.length)$('group-list').append(el('p','Nenhum grupo planejado.','muted'));updatePreview();filterCommands();
}
function configBody(b,patch={}){return {action:'save',id:b.id,name:b.display_name,prefix:b.prefix,greeting:b.greeting||'',modules:b.modules||{},commands:b.commands||{},groups:b.groups||[],...patch};}
async function save(patch){const b=activeBot();if(!b)throw Error('Crie um bot primeiro.');const v=await api('instance',configBody(b,patch));await loadBots();show(v.message);}
function renderBots(){
 $('count').textContent=data.bots.length;$('limit').textContent=data.limits.bot_limit;$('draft-stats').textContent=data.bots.length+' rascunhos • '+data.bots.reduce((n,b)=>n+(b.groups?.length||0),0)+' grupos planejados • '+Object.values(data.catalog).flat().length+' comandos no catálogo. Não são métricas de conversas.';
 $('bot-list').replaceChildren();if(!data.bots.length)$('bot-list').append(el('p','Nenhum bot criado.','muted'));
 for(const b of data.bots){const box=el('article',undefined,'card');box.append(el('span','Rascunho • conexão pendente','pill'),el('h3',b.display_name,'spaced'),el('p','Prefixo '+b.prefix+' • '+(b.groups?.length||0)+' grupos planejados','muted'));
 const row=el('div',undefined,'buttons');row.append(button('Editar',()=>{setSelected(b.id);selectPage('configuration');}),button('Ligar (pendente)',()=>selectPage('connect')),button('Desativar',()=>act(async()=>{const v=await api('instance',{id:b.id,action:'disable'});await loadBots();show(v.message);})),button('Excluir',()=>{if(confirm('Excluir somente este rascunho?'))act(async()=>{const v=await api('instance',{id:b.id,action:'delete'});await loadBots();show(v.message);});}));box.append(row);$('bot-list').append(box);}
 if(!data.bots.some(b=>b.id===selected))selected=data.bots[0]?.id||null;renderSettings();
}
async function loadBots(){data=await api('instances');renderBots();}
function renderLegacy(){const s=me?.legacy;$('legacy').hidden=!me?.admin||!s;$('admin-nav').hidden=!me?.admin;$('pro-live').hidden=!me?.admin||!security?.factors.some(f=>f.status==='verified')||security?.aal!=='aal2';if($('pro-live').hidden){pro=null;$('pro-form').hidden=true;$('nexus-group').hidden=true;}if(s){$('legacy-status').textContent=s.status;$('desired').textContent=s.desired?'Ligada':'Desligada';$('storage').textContent=s.storage;$('worker-memory').textContent=s.workerMemory==null?'—':s.workerMemory+' MB';$('worker-cpu').textContent=s.cpuPercent==null?'—':s.cpuPercent+'%';runtimeGraph(s.samples||[]);$('diagnostic-time').textContent=new Date().toLocaleTimeString('pt-BR');$('heartbeat').textContent=s.heartbeat?new Date(s.heartbeat).toLocaleString('pt-BR'):'Sem sinal';const d=s.diagnostics;$('queue-counts').textContent=d?d.media+' / '+d.commands:'—';$('runtime-counts').textContent=d?[d.processed,d.errors,d.slow,d.dropped].join(' / '):'—';}}
function renderSecurity(){const verified=security?.factors.some(f=>f.status==='verified');$('mfa-status').textContent=verified?'Autenticador ativo.':'Segundo fator ainda não configurado.';$('enroll').hidden=verified===true;$('account-id').value=me?.id||'';}
async function loadAdmin(){if(!me?.admin)return;const a=await api('administration');$('manager-memory').textContent=a.memory+' MB';$('uptime').textContent=Math.floor(a.uptime/60)+' min';$('total').textContent=a.instanceCount+(a.limited?' (amostra limitada)':'');$('incidents').replaceChildren();for(const x of a.legacy.incidents||[])$('incidents').append(el('p',new Date(x.at).toLocaleString('pt-BR')+' • '+x.status));if(!a.legacy.incidents?.length)$('incidents').append(el('p','Nenhuma falha recente registrada.','muted'));$('user-list').replaceChildren();for(const u of a.users){const row=el('div',undefined,'account-row');row.append(el('code',u.id),el('p',u.count+' rascunho(s) • '+(u.suspended?'suspensa':'ativa')+(u.administrator?' • administrador':''),'muted'));if(!u.administrator&&u.id!==me.id){const lab=el('label','Limite de bots'),n=el('input');n.type='number';n.min='0';n.max='5';n.value=u.limit;lab.append(n);const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=u.suspended;const s=el('label','Suspender configurações','switch-row');s.append(checkbox);row.append(lab,s,button('Salvar limites',()=>act(async()=>{const v=await api('administration',{id:u.id,limit:Number(n.value),suspended:checkbox.checked});await loadAdmin();show(v.message);})));}$('user-list').append(row);}}
async function refresh(silent=false){
 try{security=await api('security');if(security.required){me=null;mode('mfa');return;}me=await api('me');await loadBots();renderLegacy();renderSecurity();mode('dash');selectPage(page==='admin'&&!me.admin?'overview':page);if(page==='admin')await loadAdmin();}
 catch(e){if(e.status===401){me=null;mode('auth');if(!silent)show('Entre na sua conta.');}else show(e.message);}
}
$('auth-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const v=await api('login',{email:$('email').value,password:$('password').value});$('password').value='';await refresh(true);show(v.message);});});
$('signup').addEventListener('click',()=>{if(!$('auth-form').reportValidity())return;act(async()=>{const v=await api('signup',{email:$('email').value,password:$('password').value});$('password').value='';show(v.message);});});
$('recover').addEventListener('click',()=>{if(!$('email').reportValidity())return;act(async()=>show((await api('recover',{email:$('email').value})).message));});
$('reset-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const v=await api('reset-password',{token:recoveryToken,password:$('new-password').value});recoveryToken=null;$('new-password').value='';mode('auth');show(v.message);});});
$('logout').addEventListener('click',()=>act(async()=>{await api('logout',{});me=null;data=null;security=null;pendingFactor=null;$('enroll-box').hidden=true;$('enroll-secret').textContent='';mode('auth');show('Sessão encerrada.');}));
$('refresh').addEventListener('click',()=>act(async()=>{await refresh();}));
$('create-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const v=await api('instance',{action:'create',name:$('bot-name').value});$('bot-name').value='';await loadBots();show(v.message);});});
$('config-form').addEventListener('submit',e=>{e.preventDefault();act(()=>save({name:$('config-name').value,prefix:$('prefix').value,greeting:$('greeting').value,modules:getChecks('module-list')}));});
$('group-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const b=activeBot(),g=$('group-name').value.trim();if(!b||!g)return;await save({groups:[...(b.groups||[]),g]});$('group-name').value='';});});
$('command-form').addEventListener('submit',e=>{e.preventDefault();act(()=>save({commands:getChecks('command-list')}));});
for(const id of ['config-bot','group-bot','command-bot'])$(id).addEventListener('change',e=>setSelected(e.target.value));
for(const b of document.querySelectorAll('[data-page],[data-go]'))b.addEventListener('click',()=>selectPage(b.dataset.page||b.dataset.go));
function renderPairing(v){$('pairing-code').textContent=v.code||'';$('pairing-status').textContent=({idle:'Nenhum código solicitado.',pending:'Solicitação enviada ao WhatsApp. Use Consultar código.',ready:'Digite este código somente no WhatsApp. Ele expira rapidamente.',expired:'Código expirado. Reinicie a sessão desconectada e solicite novamente.',cleared:'Código encerrado. Atualize a situação da conexão.',error:'Não foi possível solicitar o código.'})[v.state]||'Indisponível.';}
$('pairing-request').addEventListener('click',()=>act(async()=>{if(!$('pairing-consent').checked)throw Error('Confirme a autorização primeiro.');$('pairing-code').textContent='';renderPairing(await api('pairing',{accept:true}));}));
$('pairing-refresh').addEventListener('click',()=>act(async()=>renderPairing(await api('pairing'))));
setInterval(()=>{if(me?.admin&&page==='overview'&&!document.hidden&&$('pairing-status').textContent.startsWith('Solicitação enviada'))api('pairing').then(renderPairing).catch(()=>{});},5000);
setInterval(()=>{if($('pairing-code').textContent&&me?.admin&&!document.hidden)api('pairing').then(renderPairing).catch(()=>{$('pairing-code').textContent='';});},15000);
for(const action of ['start','stop','restart'])$(action).addEventListener('click',()=>{if(action!=='start'&&!confirm('Confirmar ação na Íris principal sem desvincular o WhatsApp?'))return;act(async()=>{const v=await api('control',{action});await refresh(true);show(v.message);});});
$('enroll').addEventListener('click',()=>act(async()=>{const v=await api('mfa-enroll',{});pendingFactor=v.factor;$('enroll-secret').textContent=v.secret;$('enroll-box').hidden=false;show(v.message);}));
$('mfa-enroll-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const v=await api('mfa-verify',{factor:pendingFactor,code:$('mfa-enroll-code').value});pendingFactor=null;$('enroll-secret').textContent='';$('enroll-box').hidden=true;$('mfa-enroll-code').value='';await refresh(true);show(v.message);});});
$('mfa-login-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const factor=security.factors.find(f=>f.status==='verified');if(!factor)throw Error('Fator não encontrado.');const v=await api('mfa-verify',{factor:factor.id,code:$('mfa-login-code').value});$('mfa-login-code').value='';await refresh(true);show(v.message);});});
$('copy').addEventListener('click',()=>act(async()=>{await navigator.clipboard.writeText($('account-id').value);show('Identificador copiado.');}));
$('command-list').addEventListener('change',updatePreview);$('command-filter').addEventListener('input',filterCommands);for(const id of ['enable-visible','disable-visible'])$(id).addEventListener('click',()=>{for(const block of $('command-list').children)if(!block.hidden)for(const row of block.querySelectorAll('.switch-row'))if(!row.hidden)row.querySelector('input').checked=id==='enable-visible';updatePreview();});
const theme=$('theme');function themeSet(v){if(!['iris','ocean','light','forest','solar'].includes(v))v='iris';document.documentElement.dataset.theme=v;theme.value=v;try{localStorage.setItem('iris-theme',v);}catch{}}
theme.addEventListener('change',()=>themeSet(theme.value));try{themeSet(localStorage.getItem('iris-theme')||'iris');}catch{themeSet('iris');}
if(location.hash){const p=new URLSearchParams(location.hash.slice(1));if(p.get('type')==='recovery')recoveryToken=p.get('access_token');history.replaceState(null,'',location.pathname);}
if(recoveryToken)mode('reset');else refresh(true);

const proLabels={geral:'Geral',jogos:'Jogos',midia:'Estúdio',economia:'Economia',diversao:'Diversão',admin:'Administração'};
function proPreview(){
 $('pro-preview-title').textContent=$('pro-title').value;
 $('pro-preview').textContent=proOrder.map(k=>proLabels[k]+' — :menu '+k).join('\n')+'\n:jogos • :nexus • :studio9 • :web9';
 $('pro-preview').parentElement.dataset.gameTheme=$('pro-game-theme').value;
}
function proDrawOrder(){
 $('pro-order').replaceChildren();
 proOrder.forEach((k,i)=>{const row=el('div',undefined,'item-row');row.draggable=true;row.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',k);e.dataTransfer.effectAllowed='move';});row.addEventListener('dragover',e=>e.preventDefault());row.addEventListener('drop',e=>{e.preventDefault();const from=proOrder.indexOf(e.dataTransfer.getData('text/plain'));if(from<0||from===i)return;const [item]=proOrder.splice(from,1);proOrder.splice(i,0,item);proDrawOrder();});row.append(el('span',proLabels[k]));for(const [offset,label] of [[-1,'Subir'],[1,'Descer']]){const n=button(label,()=>{const j=i+offset;if(j<0||j>=proOrder.length)return;[proOrder[i],proOrder[j]]=[proOrder[j],proOrder[i]];proDrawOrder();});n.disabled=i+offset<0||i+offset>=proOrder.length;row.append(n);}$('pro-order').append(row);});proPreview();
}
function proRender(v){
 pro=v;const c=v.config;proOrder=c.menu.order.slice();
 $('pro-title').value=c.menu.title;$('pro-theme').value=c.theme;$('pro-game-theme').value=c.gameTheme;$('pro-spam').value=c.spam;$('pro-auto').checked=c.auto;
 $('pro-roles').replaceChildren();for(const [k,role] of Object.entries(c.roles)){const row=el('label',k,'switch-row'),select=el('select');select.dataset.role=k;for(const r of ['todos','admin','responsavel']){const o=el('option',r);o.value=r;select.append(o);}select.value=role;row.append(select);$('pro-roles').append(row);}
 $('pro-backup-time').textContent=v.backupAt?'Última cópia: '+new Date(v.backupAt).toLocaleString('pt-BR'):'Sem cópia.';
 $('pro-restore').disabled=!v.backupAt;$('pro-form').hidden=false;proDrawOrder();nexusRender(v);
}
function proRequest(action,extra={}){if(!pro)throw Error('Abra uma configuração.');return api('manager-pro',{action,group:$('pro-group').value,revision:pro.revision,...extra});}
$('pro-list').addEventListener('click',()=>act(async()=>{pro=null;$('pro-form').hidden=true;$('nexus-group').hidden=true;const v=await api('manager-pro');$('pro-group').replaceChildren();for(const g of v.groups){const o=el('option',g.label);o.value=g.ref;$('pro-group').append(o);}show(v.groups.length+' grupos autorizados'+(v.limited?' (lista limitada)':'')+'.');}));
$('pro-group').addEventListener('change',()=>{pro=null;$('pro-form').hidden=true;$('nexus-group').hidden=true;});
$('pro-load').addEventListener('click',()=>act(async()=>{if(!$('pro-group').value)throw Error('Carregue e escolha um grupo.');proRender(await api('manager-pro',{action:'get',group:$('pro-group').value}));}));
$('pro-title').addEventListener('input',proPreview);$('pro-game-theme').addEventListener('change',proPreview);
$('pro-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const config={theme:$('pro-theme').value,gameTheme:$('pro-game-theme').value,spam:$('pro-spam').value,auto:$('pro-auto').checked,roles:Object.fromEntries([...$('pro-roles').querySelectorAll('select')].map(x=>[x.dataset.role,x.value])),menu:{title:$('pro-title').value,order:proOrder.slice()}};proRender(await proRequest('save',{config}));show('Configuração do grupo salva.');});});
$('pro-backup').addEventListener('click',()=>act(async()=>{proRender(await proRequest('backup'));show('Cópia salva.');}));
$('pro-restore').addEventListener('click',()=>{if(confirm('Restaurar somente as configurações salvas?'))act(async()=>{proRender(await proRequest('restore',{confirm:true}));show('Configuração restaurada.');});});

function chartRow(label,value,max){
 const row=el('div',undefined,'nexus-chart-row'),meter=el('meter');meter.min=0;meter.max=Math.max(1,max);meter.value=Math.max(0,value);meter.setAttribute('aria-label',label);row.append(el('span',label),meter,el('strong',String(value)));return row;
}
function runtimeGraph(samples){
 const node=$('runtime-graph');node.replaceChildren();if(!samples.length){node.append(el('p','Sem amostras recentes.','muted'));return;}
 const recent=samples.slice(-12),mmax=Math.max(1,...recent.map(s=>s.memory)),cmax=Math.max(100,...recent.map(s=>s.cpu||0));
 for(const [title,key,max,unit] of [['Memória RSS','memory',mmax,'MB'],['CPU','cpu',cmax,'%']]){
 const section=el('section',undefined,'nexus-sample');section.append(el('h4',title));for(const s of recent)if(Number.isFinite(s[key]))section.append(chartRow(new Date(s.at).toLocaleTimeString('pt-BR')+' '+unit,s[key],max));node.append(section);}
}
function nexusRender(v){
 $('nexus-group').hidden=false;const stats=v.stats||{},summary=$('nexus-summary');summary.replaceChildren();
 for(const [label,n] of [['Perfis',stats.profiles],['Salas ativas',stats.activeRooms],['Replays',stats.archivedReplays],['Clubes',stats.clubs]])summary.append(el('p',label+': '+(n??0)));
 const graph=$('nexus-game-chart');graph.replaceChildren();const games=stats.games||[],max=Math.max(1,...games.map(g=>g.total));if(!games.length)graph.append(el('p','Sem resultados registrados.','muted'));for(const g of games)graph.append(chartRow(g.name,g.total,max));
 const events=$('nexus-events');events.replaceChildren();for(const e of v.events||[]){const row=el('div',undefined,'item-row'),date=new Date(e.at).toLocaleString('pt-BR',{timeZone:'America/Fortaleza'});row.append(el('span',e.title+' • '+date+' • '+e.count+' inscritos'),button('Cancelar',()=>{if(confirm('Cancelar este evento?'))act(async()=>{proRender(await proRequest('event-cancel',{event:e.key,confirm:true}));show('Evento cancelado.');});}));events.append(row);}if(!events.children.length)events.append(el('p','Nenhum evento futuro.','muted'));
 const versions=$('nexus-versions');versions.replaceChildren();for(const x of v.versions||[]){const row=el('div',undefined,'item-row');row.append(el('span',x.title+' • '+new Date(x.at).toLocaleString('pt-BR')),button('Restaurar',()=>{if(confirm('Restaurar esta versão de configuração?'))act(async()=>{proRender(await proRequest('version-restore',{version:x.key,confirm:true}));show('Versão restaurada.');});}));versions.append(row);}if(!versions.children.length)versions.append(el('p','Nenhuma versão anterior.','muted'));
 $('nexus-archive-time').textContent=v.archiveAt?'Arquivo criado em '+new Date(v.archiveAt).toLocaleString('pt-BR'):'Nenhum arquivo.';
 for(const k of ['restore','events','delete'])$('nexus-archive-'+k).disabled=!v.archiveAt;
}
$('nexus-event-form').addEventListener('submit',e=>{e.preventDefault();act(async()=>{const v=await proRequest('event-create',{title:$('nexus-event-title').value,date:$('nexus-event-date').value.replace('T',' ')});proRender(v);$('nexus-event-form').reset();show(v.notice||'Evento criado.');});});
for(const [key,action,prompt,extra] of [['create','archive-create','Criar ou substituir o arquivo de configurações e eventos futuros?',{}],['restore','archive-restore','Restaurar somente as configurações?',{}],['events','archive-restore','Restaurar configurações e recriar eventos futuros ausentes sem inscrições?',{restoreEvents:true}],['delete','archive-delete','Excluir somente o arquivo de recuperação?',{}]])$('nexus-archive-'+key).addEventListener('click',()=>{if(confirm(prompt))act(async()=>{proRender(await proRequest(action,{confirm:true,...extra}));show('Operação concluída.');});});
