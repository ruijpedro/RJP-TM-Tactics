import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMatchReportCapture,sanitizeMatchReportEvidence} from '../src/tm-match-report.js';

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
