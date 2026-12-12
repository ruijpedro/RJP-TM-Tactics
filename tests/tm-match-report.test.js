import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMatchReportCapture,parsePastedMatchReport,sanitizeMatchReportEvidence} from '../src/tm-match-report.js';

const page={
 kind:'matchDom',url:'https://trophymanager.com/matches/987',
 club:'A.D.C.R.Pereira', title:'Trophy Manager | Relatório',
 text:[
  'Sede', 'A.D.C.R.Pereira','(A.D.C.R.Pereira)','3 - 1','União Desportiva de Leiria','(Leiria)',
  'Relatório do Jogo',
  '13’ M. Loreto', '51’ T. Abreu 1 - 0','52’ D. Balbina 1 - 1',
  '63’ L. Regra 2 - 1','67’ L. Regra 3 - 1','71’ R. Cargaleiro',
  '45%', 'Posse', '55%', '8', 'Remates', '4','6','Remates à baliza','4',
  '3','Cartões amarelos','3','1','Cartões vermelhos','0',
  'Relatório dos Jogadores',
  'GR R. Velasco 4.8','D R. Cargaleiro 6.3','D T. Abreu 8.4','A L. Regra 8.8',
  'Condições e Espectadores','Pontapé inicial: 2026-12-05'
 ].join('\n')
};
test('lê resultados finais, distingue casa/fora, recolhe estatísticas e mantém indícios',()=>{
 const x=parseMatchReportCapture(page);
 assert.equal(x.date,'2026-12-05');
 assert.equal(x.homeGoals,3);assert.equal(x.awayGoals,1);
 assert.equal(x.homeTeam,'A.D.C.R.Pereira');assert.equal(x.awayTeam,'União Desportiva de Leiria');
 assert.equal(x.suggestedVenue,'casa');
 assert.deepEqual(x.stats.possession,{home:45,away:55});
 assert.deepEqual(x.stats.shots,{home:8,away:4});
 assert.deepEqual(x.stats.redCards,{home:1,away:0});
 assert.ok(x.events.length>0);
 assert.ok(x.ratings.length>0);
});
test('inverte local quando o clube é visitante sem trocar o placar apresentado',()=>{
 const x=parseMatchReportCapture({...page,club:'União Desportiva de Leiria'});
 assert.equal(x.suggestedVenue,'fora');assert.equal(x.homeGoals,3);
});
test('não importa páginas vivas com marcador zero nem capturas alheias ao TM',()=>{
 assert.throws(()=>parseMatchReportCapture({url:page.url,text:'A.D.C.R.Pereira\n0 - 0\n00:00\nUnião Desportiva de Leiria'}),/relatório/i);
 assert.throws(()=>parseMatchReportCapture({...page,url:'https://bad.example/matches/987'}),/oficial/);
});
test('não inventa a data ou local de confronto desconhecido',()=>{
 const x=parseMatchReportCapture({...page,club:'Outro clube',text:page.text.replace('Pontapé inicial: 2026-12-05','Data do estádio')});
 assert.equal(x.date,'');assert.equal(x.suggestedVenue,'');
});
test('sanitiza evidências de relatório, limites e domínio',()=>{
 const x=parseMatchReportCapture(page);
 const stored=sanitizeMatchReportEvidence({...x,events:Array(120).fill('e'),ratings:[{name:'R. Velasco',rating:4.8},{name:'Errado',rating:99}]});
 assert.equal(stored.events.length,60);assert.equal(stored.ratings.length,1);
 assert.equal(stored.stats.shots.home,8);
 assert.equal(sanitizeMatchReportEvidence({...x,sourceUrl:'https://evil.example/'}),null);
});

test('texto colado na WebApp é identificado como origem não verificada',()=>{
 const parsed=parsePastedMatchReport(page.text,'A.D.C.R. Pereira');
 assert.equal(parsed.sourceKind,'manual');
 assert.equal(parsed.sourceUrl,'');
 assert.equal(parsed.suggestedVenue,'casa');
 assert.match(parsed.note,/não é possível verificar a origem/i);
 const safe=sanitizeMatchReportEvidence(parsed);
 assert.equal(safe.sourceKind,'manual');
 assert.equal(safe.sourceUrl,'');
 assert.deepEqual(safe.stats.shots,{home:8,away:4});
});
test('não permite mascarar URL de outro domínio como captura manual',()=>{
 assert.throws(()=>parseMatchReportCapture({...page,captureMethod:'manual',url:'https://atacante.example'}),/Apenas capturas/);
 assert.equal(sanitizeMatchReportEvidence({sourceKind:'manual',sourceUrl:'https://trophymanager.com/matches/42'}),null);
 assert.equal(sanitizeMatchReportEvidence({sourceUrl:'https://atacante.example/matches/1'}),null);
 assert.throws(()=>parsePastedMatchReport(' ', 'A.D.C.R. Pereira'),/Cola o texto/);
 assert.throws(()=>parsePastedMatchReport('a'.repeat(30001)),/extenso/);
});
test('captura oficial normaliza a pontuação e espaços do nome do clube',()=>{
 const parsed=parseMatchReportCapture({...page,club:'A. D. C. R. Pereira'});
 assert.equal(parsed.suggestedVenue,'casa');
 const normalized=sanitizeMatchReportEvidence(parsed);
 assert.equal(normalized.sourceKind,'tm');
 assert.equal(normalized.sourceUrl,page.url);
});
test('um jogo em curso continua a não ser interpretado como relatório final',()=>{
 assert.throws(()=>parsePastedMatchReport('A.D.C.R.Pereira\\n0 - 0\\n00:00\\nUnião Desportiva de Leiria'),/relatório/i);
});
