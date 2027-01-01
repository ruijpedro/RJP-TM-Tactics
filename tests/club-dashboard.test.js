import test from 'node:test';
import assert from 'node:assert/strict';
import {clubDashboard,auditFormation} from '../src/club-dashboard.js';
import {compareFormations} from '../src/analysis.js';
import {demoPlayers} from '../src/demo.js';
const forms=compareFormations(demoPlayers);
const game=(id,date,gf,ga)=>({id,date,opponent:'Rival '+id,gf,ga,playerRatings:[{id:'p',rating:6}]});
test('painel de exemplo nunca atribui forma competitiva nem Índice do XI ao clube real',()=>{
 const r=clubDashboard({players:demoPlayers,demo:true,club:''},forms);
 assert.equal(r.demo,true);assert.equal(r.index,null);
 assert.equal(r.recentSummary.played,0);assert.equal(r.top.length,0);
});
test('registos reais produzem forma dos últimos cinco jogos e anos civis, não palmarés fictício',()=>{
 const history=[game('a','2026-12-01',2,1),game('b','2026-12-03',1,1),
 game('c','2026-12-05',0,2),game('d','2026-12-08',3,2),game('e','2026-12-10',1,0),
 game('f','2025-12-12',0,7)];
 const r=clubDashboard({players:demoPlayers,demo:false,club:'Meu Clube',matchHistory:history},forms);
 assert.equal(r.roster,demoPlayers.length);assert.equal(r.recentSummary.played,5);
 assert.equal(r.recentSummary.wins,3);assert.equal(r.recentSummary.draws,1);
 assert.equal(r.recentSummary.losses,1);assert.equal(r.recentSummary.points,10);
 assert.equal(r.recentSummary.gf,7);assert.equal(r.recentSummary.ga,6);
 assert.equal(r.recordedMatches,6);assert.equal(r.years[0].year,'2026');
 assert.equal(r.years[1].year,'2025');assert.equal(r.years[1].played,1);
 assert.equal(r.club,'Meu Clube');
});
test('índice é a média do XI e evidencia perda por adaptação posicional',()=>{
 const a=auditFormation(forms[0]);assert.ok(a);
 assert.equal(a.lines.length,11);assert.ok(a.positionLoss>=0);
 assert.ok(a.positionFit>=0&&a.positionFit<=100);
 assert.ok(Math.abs(a.score-forms[0].average)<0.11);
 assert.equal(a.outside,a.lines.filter(s=>s.outside).length);
});
test('sem onze válido nunca inventa índice ou estrelas de jogadores',()=>{
 const a=clubDashboard({club:'Novo',players:demoPlayers.slice(0,4),demo:false},[]);
 assert.equal(a.index,null);assert.equal(a.best,null);assert.equal(a.top.length,0);
 assert.equal(a.recentSummary.played,0);assert.deepEqual(a.years,[]);
 assert.equal(auditeFormationSafe(null),null);
});
function auditeFormationSafe(x){return auditFormation(x);}
test('não altera qualquer jogo, atributo ou ordem original durante o cálculo',()=>{
 const matches=[game('b','2026-12-10',1,1),game('a','2026-12-08',2,0)];
 const original=structuredClone(matches),roster=structuredClone(demoPlayers);
 clubDashboard({players:demoPlayers,matchHistory:matches,demo:false},forms);
 assert.deepEqual(matches,original);assert.deepEqual(demoPlayers,roster);
});
