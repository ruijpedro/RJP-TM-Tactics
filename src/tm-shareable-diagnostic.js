/**
 * Diagnóstico partilhável das capturas TM. Nunca inclui HTML, texto do jogo,
 * adversário, nomes de jogadores, URLs, parâmetros, identificadores ou cookies.
 * Só é produzido na memória quando o utilizador escolhe copiar.
 */
const TYPES=new Set(['preview','post']);
const STATES=new Set(['awaiting','ready','partial','failed']);
const FIELDS={preview:['adversario','data','local'],post:['resultado','equipas','data','local']};
const ISSUE={awaiting:'aguarda-captura',ready:'revisao-humana',partial:'campos-incompletos',failed:'captura-rejeitada'};
const reasons=new Set(['origem-invalida','relatorio-incompleto','pagina-vazia','pagina-login','pagina-pos-jogo','marcador-detetado','varios-jogos','antevisao-nao-identificada']);
const safeVersion=v=>/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(String(v||''))?String(v):'desconhecida';
export function createTMShareableDiagnostic(notice,{version='',focusedImport=false}={}){
 if(!notice||!TYPES.has(notice.type)||!STATES.has(notice.kind))
  throw Error('Não existe uma tentativa de importação válida para diagnosticar.');
 const type=notice.type;
 const audited=Array.isArray(notice.missing)&&
  notice.missing.every(f=>FIELDS[type].includes(f));
 const detected=audited?FIELDS[type].filter(f=>!notice.missing.includes(f)):[];
 const missing=audited?FIELDS[type].filter(f=>notice.missing.includes(f)):[];
 const size=Number(notice.source?.textLength);
 const textSize=!Number.isFinite(size)||size<=0?'indisponivel':
  size<400?'menos-400':size<2000?'400-1999':size<10000?'2000-9999':'10000-ou-mais';
 return {
  schema:'rjp-tm-import-diagnostico-v1',
  appVersion:safeVersion(version),
  type,state:notice.kind,issue:notice.kind==='failed'&&reasons.has(notice.reason)?notice.reason:ISSUE[notice.kind],
  input:notice.manual?'texto-manual':focusedImport?'botao-nativo-especifico':'botao-compatibilidade',
  received:Boolean(notice.source?.path||notice.source?.title||size>0),
  textSize,
  extractedFields:notice.kind==='ready'||notice.kind==='partial'?detected:[],
  missingFields:notice.kind==='ready'||notice.kind==='partial'?missing:[]
 };
}
