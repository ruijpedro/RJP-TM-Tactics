const key=s=>String(s||'').normalize('NFD').replace(/[^\p{L}\d]/gu,'').toLowerCase();
export const predictedHeading=/^onze(?:s)? iniciais previstos$/im;
export function predictedTeams(text,club){
 const rows=text.split('\n').map(s=>s.trim()).filter(Boolean);
 const pivot=rows.findIndex(s=>predictedHeading.test(s));
 if(pivot<0)return null;
 const pair=rows.slice(0,pivot).filter(s=>!/^(\d|\s)+$/.test(s)).at(-1)||'';
 const words=pair.split(/\s+/);
 const sides=[0,1].map(()=>({starters:[],subs:[]}));
 let opponent='';
 if(key(club)&&words.length<=16&&!/\s(?:vs?\.?|versus|×|[-–—])\s/i.test(pair)){
  for(let i=1;i<words.length;i++){
   const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
   const rival=key(a)===key(club)?b:key(b)===key(club)?a:'';
   if(rival&&key(rival)!==key(club)&&/^[\p{L}\d][\p{L}\d .’'&-]{1,70}$/u.test(rival)&&!/^vs?\b/i.test(rival))opponent=rival;
  }
 }
 const tactics=[],doubts=[];
 rows.forEach((s,i)=>{
  const m=s.match(/^(Sub|GR|MD|DM|MO|D|M|A)\s*(\p{Lu}\.\s*[\p{L} .’'-]{2,65})$/u);
  if(m){
   const side=sides[i<pivot?0:1],sub=m[1]==='Sub',list=sub?side.subs:side.starters;
   if(list.length<11)list.push(sub?m[2]:m[1]+' · '+m[2]);
  }
  const t=s.match(/^(.{1,32}?)(Mentalidade|Estilo de ataque)(.{1,32})$/i);
  if(t)tactics.push(t[2]+': '+t[1].trim()+' / '+t[3].trim());
  if(/^Questionável$/i.test(rows[i-1])&&!t&&s.length<=100)
   doubts.push(...s.split(/(?<=\p{Ll})(?=\p{Lu}\.?\s)/u));
 });
 return {opponent,sides,tactics,doubts};
}
