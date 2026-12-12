/**
 * Encaminhamento de capturas TM feitas pelo utilizador no navegador integrado.
 * O URL, a intenção (pré/pós-jogo) e a estrutura textual impedem importar
 * uma página genérica, login ou marcador ao vivo como relatório terminado.
 * Não acede à sessão do navegador externo nem faz pedidos automáticos ao TM.
 */
const official=url=>/^https:\/\/(?:www\.)?trophymanager\.com(?:\/|$)/i.test(String(url||''));
export const isFinalTMReport=text=>
 /relat[oó]rio do jogo|match report|game report/i.test(String(text||'')) &&
 /relat[oó]rio dos jogadores|player report|player ratings/i.test(String(text||''));
export const previewEvidence=text=>
 /preview|antevis[aã]o|pr[oó]ximo\s+(?:jogo|advers[aá]rio)|next\s+(?:match|opponent)|calend[aá]rio|schedule|fixture/i.test(String(text||''));
export function routeTMCapture(payload,{type='',matchId=''}={}){
 if(!payload||typeof payload!=='object'||!official(payload.url))
  throw Error('A captura tem de vir de uma página oficial do Trophy Manager.');
 if(payload.kind==='marketPlayer')return 'market';
 if(matchId)return 'lineup';
 const report=isFinalTMReport(payload.text);
 const required=type||payload.captureType||'';
 if(required==='post'){
  if(!report)throw Error('Esta página não é um relatório final. Abre o jogo concluído → Relatório do Jogo e volta a importar.');
  return 'post';
 }
 if(required==='preview'){
  if(report)throw Error('Estás num relatório pós-jogo. Escolhe Importar Pós-jogo para este jogo.');
  if(!previewEvidence((payload.title||'')+'\n'+(payload.text||'')))
   throw Error('Esta página não apresenta uma antevisão identificável. Abre o calendário e o Preview do próximo jogo.');
  return 'preview';
 }
 if(report)return 'post';
 if(previewEvidence((payload.title||'')+'\n'+(payload.text||'')))return 'preview';
 throw Error('Página não identificada. Abre o Preview ou o Relatório final e usa o respetivo botão de importação.');
}
