import test from 'node:test';
import assert from 'node:assert/strict';
import {playerRows,suggestions,confirmedStats,advice} from '../src/post-analysis.js';
import {parsePastedMatchReport,sanitizeMatchReportEvidence} from '../src/tm-match-report.js';
const source=['Clube A','2 - 1','Equipa B','Relatório do Jogo','55%Posse de bola45%','10Remates7','6 Remates à baliza 1','8Cantos2','2 Foras de jogo 0','0Cartões vermelhos1','37’ B. Sousa 🟥','Relatório dos Jogadores','GRR. Lima6,5','D B. Sousa 4.7 🟥','M V. Ramos','7,3','A I. Lopes 90 min 8.0 ⚽⚽','Condições e Espectadores'].join('\n');
test('cartões, minutos, golos, notas e estatísticas sobrevivem à gravação',()=>{
 const r=sanitizeMatchReportEvidence(parsePastedMatchReport(source,'Equipa B'));
 assert.equal(r.ratings.length,4);
 assert.equal(r.ratings[0].name,'R. Lima');
 assert.equal(r.ratings[1].red,1);
 assert.equal(r.ratings[2].rating,7.3);
 assert.equal(r.ratings[3].minutes,90);
 assert.equal(r.ratings[3].goals,2);
 assert.equal(r.stats.corners.home,8);
 assert.equal(r.stats.offsides.away,0);
 assert.equal(r.stats.possession.away,45);
 assert.equal(r.stats.yellowCards,undefined);
 assert.ok(r.events.some(x=>x.includes('Sousa')));
});
test('não associa nomes ambíguos ou duas notas ao mesmo jogador',()=>{
 const roster=[{name:'Rui Lima',id:10},{name:'Rafael Lima',id:11},{name:'Vítor Ramos',id:12}];
 const rows=playerRows(['GR R. Lima 7.2','M V. Ramos 6,5']);
 assert.deepEqual(suggestions(rows,roster),['','12']);
 assert.deepEqual(suggestions([...rows,rows[1]],roster),['','','']);
});
test('conselhos respeitam a equipa visitante e notas confirmadas',()=>{
 const m={venue:'fora',gf:1,ga:2,reportEvidence:parsePastedMatchReport(source),playerRatings:[{playerId:'8',playerName:'Sousa',rating:4.7}]};
 const tips=advice(m,m).join(' ');
 assert.match(tips,/expulsão/);assert.match(tips,/1 de 7/);assert.match(tips,/Sousa/);
 assert.doesNotMatch(advice({...m,venue:'casa'}).join(' '),/expulsão|Sousa/);
});
test('rejeita estatísticas contraditórias e preserva zeros',()=>{
 assert.deepEqual(confirmedStats({stat_redCards_home:'0',stat_redCards_away:'0'}),{redCards:{home:0,away:0}});
 assert.throws(()=>confirmedStats({stat_shots_home:'3'}));
 assert.throws(()=>confirmedStats({stat_shots_home:3,stat_shots_away:4,stat_shotsOnTarget_home:4,stat_shotsOnTarget_away:1}));
 assert.deepEqual(sanitizeMatchReportEvidence({sourceKind:'manual',stats:{shots:{home:null,away:0}},ratings:[{name:'Teste',rating:null}]}).stats,{});
});
