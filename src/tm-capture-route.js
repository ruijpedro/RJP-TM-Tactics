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
import {fixtures,reportHeading,loginPage,previewBlock} from './tm-fixture.js';
const reject=(code,message)=>{throw Object.assign(new Error(message),{code});};
export const previewEvidence=text=>
 /\b(?:onzes? iniciais previstos|preview|antevis[aã]o|pr[eé][ -]jogo|pr[oó]ximo\s+(?:jogo|advers[aá]rio|partido|rival)|next\s+(?:match|opponent)|calend[aá]rio|schedule|fixtures?|previa|avant-match|prochain\s+(?:match|adversaire)|vorschau|nächste[r]?\s+(?:spiel|gegner)|anteprima|prossimo\s+(?:avversario|incontro))\b/i.test(String(text||''));
export function routeTMCapture(payload,{type='',matchId='',club=''}={}){
 if(!payload||typeof payload!=='object'||!official(payload.url))
  reject('origem-invalida','A captura tem de vir de uma página oficial do Trophy Manager.');
 if(payload.kind==='marketPlayer')return 'market';
 if(matchId)return 'lineup';
 const report=isFinalTMReport(payload.text);
 const required=type||payload.captureType||'';
 if(required==='post'){
  if(!report)reject('relatorio-incompleto','Esta página não é um relatório final. Abre o jogo concluído → Relatório do Jogo e volta a importar.');
  return 'post';
 }
 if(report&&required!=='preview')return 'post';
 const raw=[payload.title,payload.text].join('\n').trim();
 if(!raw)reject('pagina-vazia','A página está vazia. Espera que o jogo carregue.');
 if(loginPage(raw))reject('pagina-login','A página de início de sessão não contém uma antevisão identificável. Entra no TM e abre o jogo.');
 if(report||reportHeading(raw))reject('pagina-pos-jogo','Estás num relatório pós-jogo. Escolhe Importar Pós-jogo para este jogo.');
 const page=previewBlock(raw);
 if(page===null)reject('marcador-detetado','Não consegui separar o marcador da antevisão. Revê o texto e mantém apenas o próximo jogo.');
 if(previewEvidence(page))return 'preview';
 const games=fixtures(page,payload.club||club);
 const matchPage=/^https:\/\/(?:www\.)?trophymanager\.com\/matches\/\d+(?:[/?#]|$)/i.test(payload.url);
 if(games.length===1&&(games[0].opponent||matchPage||/\b(?:20\d\d-\d\d-\d\d|\d{1,2}[./-]\d{1,2}[./-]20\d\d)\b/.test(page)))return 'preview';
 if(games.length>1)reject('varios-jogos','Há vários jogos na captura. Abre apenas o próximo jogo.');
 reject('antevisao-nao-identificada','Esta página não apresenta uma antevisão identificável. Abre o jogo no calendário ou revê o texto capturado.');
}
