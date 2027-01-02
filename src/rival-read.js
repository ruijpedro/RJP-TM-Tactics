import {parseMarketProfile,readAttribute} from './market-profile.js';
import {profileFields} from './matchups.js';

const words=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/\p{L}+/gu)||[];
function matches(expected,actual){
 const [first,...rest]=words(expected),a=words(actual);
 return rest.length>0&&a.length>rest.length&&(first.length===1?a[0][0]===first:a[0]===first)
  &&a.slice(-rest.length).join(' ')===rest.join(' ')&&(first.length===1||a.length===rest.length);
}
export function scopeOf(e){
 return e&&JSON.stringify([e.opponent,e.date,e.venue,e.capturedAt,e.side,e.predicted?.sides?.[1-e.side]?.starters]);
}
export function validRequest(req,e,now=Date.now()){
 return !!(req?.key&&e&&req.scope===scopeOf(e)&&now>=req.time&&now-req.time<900000);
}
export function readRival(list,key,input){
 const item=list.find(x=>x.key===key);
 if(!item)throw Error('Volta a abrir a antevisão.');
 const native=typeof input!=='string';
 const lines=String(native?input.text||'':input).slice(0,25000).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const url=native&&input.url;
 const id=native&&/^https:\/\/(?:www\.)?trophymanager\.com\/players\/(\d+)(?:[/?#]|$)/i.exec(url)?.[1];
 if(native&&(!id||input.kind!=='marketPlayer'||(input.id&&String(input.id)!==id)))throw Error('Abre o perfil individual no TM.');
 const known=String(item.player.id||'');
 if(id&&/^\d+$/.test(known)&&known!==id)throw Error('O identificador do jogador é diferente.');
 const name=(native&&parseMarketProfile({url}).name)||lines[0]||'';
 const candidates=list.filter(x=>matches(x.player.name,name));
 if(candidates.length!==1||candidates[0]!==item)throw Error('Nome diferente ou ambíguo. Confirma o jogador e preenche manualmente.');
 const fields=new Set(item.options.flatMap(profileFields)),values={};
 function pair(label,cell){
  const data={};readAttribute(data,label,cell);
  for(const k of fields)if(data[k]!=null){
   if(values[k]&&values[k]!==data[k])throw Error('Há atributos contraditórios. Revê o perfil.');
   values[k]=data[k];
  }
 }
 if(native)for(const row of input.rows||[])for(let i=1;i<row.length;i++)pair(row[i-1].text,row[i]);
 for(let i=1;i<lines.length;i++){
  const m=lines[i].match(/^([\p{L} ]+?)\s*(?::\s*|\s+)(\d{1,2})$/u);
  if(m)pair(m[1],{text:m[2]});
  else if(/^[\p{L} ]+:?$/u.test(lines[i])&&/^\d{1,2}$/.test(lines[i+1]))pair(lines[i],{text:lines[i+1]});
 }
 if(!Object.keys(values).length)throw Error('Sem atributos úteis para esta posição. Confirma os valores manualmente.');
 return {name,values};
}
