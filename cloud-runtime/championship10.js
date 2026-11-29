import {randomInt} from 'node:crypto';
export const groupSchedule10=[[[0,1],[2,3]],[[2,0],[3,1]],[[0,3],[1,2]]];
const aliases=(c,id)=>'P'+(c.ids.indexOf(id)+1);
export function initGroups10(c,choose=randomInt){
 const draw=c.ids.slice();
 for(let i=draw.length-1;i>0;i--){const j=choose(i+1);[draw[i],draw[j]]=[draw[j],draw[i]];}
 c.stage='groups';c.groupRound=0;c.groups=[];
 for(let i=0;i<draw.length;i+=4){const ids=draw.slice(i,i+4);c.groups.push({ids,rows:ids.map((id,seed)=>({id,seed,played:0,w:0,d:0,l:0,points:0}))});}
}
export function groupPairs10(c){
 const schedule=groupSchedule10[c.groupRound-1];
 if(!schedule)throw Error('Invalid group round');
 return c.groups.flatMap((g,group)=>schedule.map(([a,b])=>({ids:[g.ids[a],g.ids[b]],group,room:null,settled:false,winner:null,draws:0})));
}
export function groupResult10(c,p,w,ids){
 if(c.stage!=='groups'||p.settled||![0,1,2].includes(w)||!p.ids.every((id,i)=>id===ids[i]))return false;
 const rows=c.groups[p.group]?.rows,first=rows?.find(r=>r.id===ids[0]),second=rows?.find(r=>r.id===ids[1]);
 if(!first||!second)return false;
 first.played++;second.played++;p.settled=true;p.winner=w?ids[w-1]:null;
 if(!w){first.d++;second.d++;first.points++;second.points++;}
 else {const win=w===1?first:second,lose=w===1?second:first;win.w++;lose.l++;win.points+=3;}
 return true;
}
export function standings10(group){return group.rows.slice().sort((a,b)=>b.points-a.points||b.w-a.w||a.seed-b.seed);}
export function qualifiers10(c){
 const ranked=c.groups.map(standings10),next=[];
 // Adjacent groups cross: A1 x B2, B1 x A2, etc.
 for(let i=0;i<ranked.length;i+=2)next.push(ranked[i][0].id,ranked[i+1][1].id,ranked[i+1][0].id,ranked[i][1].id);
 return next;
}
export function groupTable10(c){
 if(!c.groups?.length)return 'Grupos sorteados no início. 3 pontos por vitória, 1 por empate, 0 por derrota. Desempate: vitórias e ordem do sorteio.';
 return c.groups.map((g,i)=>'Grupo '+String.fromCharCode(65+i)+'\n'+standings10(g).map((r,j)=>(j+1)+'. '+aliases(c,r.id)+' • '+r.points+' pts • '+r.played+' J • '+r.w+' V '+r.d+' E '+r.l+' D'+(c.groupRound===3&&c.stage!=='groups'&&j<2?' • classificado':'')).join('\n')).join('\n\n');
}
export function publicCup10(c){
 if(!c||c.format!=='groups')return null;
 return {game:c.k,phase:c.phase,stage:c.stage||'lobby',size:c.size,count:c.ids.length,groupRound:c.groupRound||0,round:c.round||0,
 groups:(c.groups||[]).map((g,i)=>({name:String.fromCharCode(65+i),rows:standings10(g).map(r=>({player:aliases(c,r.id),played:r.played,w:r.w,d:r.d,l:r.l,points:r.points}))})),
 pairs:(c.pairs||[]).map(p=>({players:p.ids.map(id=>aliases(c,id)),room:p.room,settled:!!p.settled||!!p.winner,winner:p.winner?aliases(c,p.winner):null})),
 champion:c.champion?aliases(c,c.champion):null};
}
