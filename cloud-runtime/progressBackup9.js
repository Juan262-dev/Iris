const fields=['w','l','d','c','points'];
const cap=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1000000):0;
const stats=p=>Object.fromEntries(Object.entries(p.cardStats||{}).filter(([k,v])=>/^[a-z0-9]{1,30}$/.test(k)&&v&&typeof v==='object').slice(0,100).map(([k,v])=>[k,Object.fromEntries(fields.map(f=>[f,cap(v[f])]))]));
export function progressBackup9(state,id,arg,now=Date.now()){
 const p=state.players?.[id],out=(text,changed=false)=>({text,changed});if(!p)return out('Use :perfil.');
 if(arg==='apagar'){delete p.progressBackup9;return out('Sua cópia de progresso foi removida.',true);}
 if(arg==='criar'){p.progressBackup9={at:now,xp:cap(p.xp),stats:stats(p)};return out('Cópia individual criptografada salva por até 7 dias. Inclui XP e estatísticas dos jogos compatíveis, não moedas, fotos, mensagens ou cartas.',true);}
 if(arg==='restaurar confirmar'){const b=p.progressBackup9;if(!b||b.at+604800000<=now)return out('Cópia ausente ou expirada.');p.xp=Math.max(Number.isSafeInteger(p.xp)?p.xp:0,cap(b.xp));p.cardStats??={};for(const [k,v] of Object.entries(b.stats||{})){const s=p.cardStats[k]??={};for(const f of fields)s[f]=Math.max(Number.isSafeInteger(s[f])?s[f]:0,cap(v[f]));}return out('Progresso recuperado sem duplicar pontos, moedas ou restaurar perfis apagados.',true);}
 return out('Backup individual de progresso: :backupjogos9 criar | restaurar confirmar | apagar. '+(p.progressBackup9?.at+604800000>now?'Cópia disponível.':'Sem cópia válida.'));
}
export function pruneProgressBackup9(state,now=Date.now()){let changed=false;for(const p of Object.values(state.players||{}))if(p.progressBackup9&&p.progressBackup9.at+604800000<=now){delete p.progressBackup9;changed=true;}return changed;}
