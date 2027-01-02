import {duelOptions} from './duel-options.js';
import {opponentPlan} from './opponent-plan.js';
import {priorities} from './scout-priority.js';
import {scopeOf,validRequest,readRival} from './rival-read.js';
const RIVAL_REQUEST='rjp_tm_rival_request';
import {profiles,profileFields,saveProfile,central,deadBalls} from './matchups.js';
import {flankReport,rivals} from './duels.js';
import {coach} from './coach.js';
import {percent,reviewFitness,planFitness} from './fitness-review.js';
import {labels as postLabels,advice as postAdvice,suggestions,confirmedStats} from './post-analysis.js';
import {identify,scout,compareXI,linkedPreview,snapshot} from './preview-scout.js';
import {valuationScenarios,renewalPlan} from './renewal.js';
import {directorReport,simulateSales} from './director.js';
import {clubDashboard} from './club-dashboard.js';
import {parseMarketProfile} from './market-profile.js';
import {APP_VERSION,confirmOtaReady,checkOtaUpdate,installOtaUpdate} from './ota.js';
import './style.css';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { demoPlayers } from './demo.js';
import { FORMATIONS,POSITIONS,LABELS,OUT_SKILLS,GK_SKILLS,normalizePlayer,normalizeRoster,compareFormations,analyzeFormation,rankByPosition,styleAdvice,preferredMentality,suitability,comparePlayersForPosition,suggestPositions,teamPositionSuggestions,POSITION_NAMES,parsePositions,combinedFormations,validateCustomFormation,positionsByLine,foreignStatus,availabilitySummary,unavailableReason,playerPositionProfile,compareFormationLineups } from './analysis.js';
import { importText,downloadRoster } from './import.js';
import { LEVELS,trainingPlan,recruitmentProfile,marketShortlist } from './development.js';
import { emptyOpponent,normalizeOpponentGame,normalizeOpponent,scoutNextMatch,OPPONENT_STYLES,OPPONENT_MENTALITIES,ATTACK_DIRECTIONS } from './opponent.js';
import { parsePreviewCapture } from './preview.js';
import {predictRival,compareWithRival,rivalGamePlan} from './rival.js';
import {playerSnapshot,mergeSnapshot,snapshotsFor,progressionReport,sanitizeHistory} from './progression.js';
import {investmentCandidate,investmentAnalysis,sanitizeInvestmentList} from './investment.js';
import {candidateSquadImpact} from './scouting.js';
import {normalizeOwnMatch,sanitizeOwnMatches,ownMatchSummary,normalizeActualStarters} from './match-review.js';
import {createMatchPlan,sanitizeMatchPlans,evaluateMatchPlans} from './match-plan.js';
import {matchPageLineupCandidates} from './tm-match-capture.js';
import {routeTMCapture} from './tm-capture-route.js';
import {inspectTMExtraction,importedSourceSummary,pendingTMIntent} from './tm-import-status.js';
import {createTMShareableDiagnostic} from './tm-shareable-diagnostic.js';
import {parseMatchReportCapture,parsePastedMatchReport,sanitizeMatchReportEvidence} from './tm-match-report.js';
import {normalizePlayerMatchRating,sanitizePlayerMatchRatings,rotationAlerts,recommendRotation,playerFormHistory,formWatchlist} from './player-form.js';
const STORAGE='rjp_tm_tactics_v1';
const TM_CAPTURE_KEY='rjp_tm_tactics_tm_capture_pending';
const TMBridge=registerPlugin('TMBridge');
let db;
try{db=JSON.parse(localStorage.getItem(STORAGE)||'null');}catch{}
if(!db||!Array.isArray(db.players))db={players:demoPlayers,demo:true,updated:null,club:'',formations:[]};
if(!Array.isArray(db.formations))db.formations=[];
if(!('clubCountry' in db))db.clubCountry='';
if(!('maxForeigners' in db))db.maxForeigners=5;
if(!('quotaScope' in db))db.quotaScope='convocados';
if(!db.opponent||typeof db.opponent!=='object'||!Array.isArray(db.opponent.matches))db.opponent=emptyOpponent();
if(!db.preview||typeof db.preview!=='object')db.preview=null;
if(!Array.isArray(db.rivalRoster))db.rivalRoster=[];
if(typeof db.rivalCountry!=='string')db.rivalCountry='';
if(!Array.isArray(db.progressHistory))db.progressHistory=[];
db.progressHistory=sanitizeHistory(db.progressHistory,new Set(db.players.map(p=>p.id)));
if(!Array.isArray(db.investments))db.investments=[];
db.investments=sanitizeInvestmentList(db.investments);
if(!Array.isArray(db.matchHistory))db.matchHistory=[];
db.matchHistory=sanitizeOwnMatches(db.matchHistory);
if(!db.directorProfiles||typeof db.directorProfiles!=='object'||Array.isArray(db.directorProfiles))db.directorProfiles={};
if(!Array.isArray(db.matchPlans))db.matchPlans=[];
db.matchPlans=sanitizeMatchPlans(db.matchPlans);
const state={saleIds:[],importStage:'preview',importNotice:null,formPlayerId:'',ratingEvidenceMatchId:'',reportDraft:null,nativeDomMatchCapable:false,nativeFocusedImport:false,actualElevenSuggestion:null,actualElevenMatch:null,rivalCandidate:null,tab:'analise',formation:'auto',position:'DC',detail:null,edit:null,sort:'score',compareA:null,compareB:null,tacticDraft:null,tacticOrigin:null,devView:'treino',devPlayer:'',devRole:'auto',devPosition:'DC',devLevel:'competitivo',investmentEdit:null,reviewVenue:'todos',reviewLevel:'todos'};
const $=id=>document.getElementById(id);
const isNative=Capacitor.isNativePlatform();
if(isNative){
 const pendingBoot=pendingTMIntent(localStorage.getItem(TM_CAPTURE_KEY));
 if(pendingBoot?.type)state.importNotice={type:pendingBoot.type,kind:'awaiting',message:'Importação iniciada. Abre a página correspondente no TM e toca no botão de captura.',source:null};
}
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n||0).toFixed(1).replace('.',',');
const capScore=n=>n>=75?'excellent':n>=60?'good':n>=45?'medium':'bad';
function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(db));}catch(e){notify('Sem espaço para gravar o plantel. Exporta um backup.',true);}}
function notify(message,error=false){const t=$('toast');if(!t)return;t.textContent=message;t.className='toast '+(error?'error':'');clearTimeout(notify.timer);notify.timer=setTimeout(()=>t.className='toast hidden',4800);}
function render(){
 const quotaOptions={maxForeigners:db.maxForeigners,clubCountry:db.clubCountry};
 const result=compareFormations(db.players,db.formations,quotaOptions);let selection=result[0]||null;
 if(state.formation!=='auto')selection=result.find(r=>r.name===state.formation)||selection;
 $('app').innerHTML=`
 <header class="topbar"><div class="brand"><img src="./icons/icon.svg" alt=""/><div><strong>RJP TM <em>TACTICS</em></strong><small>ASSISTENTE DE TREINADOR · V${safe(APP_VERSION)}</small></div></div><button class="top-action" id="otaCheck" title="Verificar atualização">↻ Atualizar</button><button class="top-action" data-action="openTM" title="Abrir Trophy Manager">↗ <span>Jogar TM</span></button></header>
 <main class="main">
  <section class="topnote ${db.demo?'demo':'real'}"><span class="dot"></span>${db.demo?'MODO DEMONSTRAÇÃO — 23 jogadores fictícios':safe(db.club||'PLANTEL IMPORTADO')+' · '+db.players.length+' jogadores'}<span class="small">${db.demo?'Importa o teu plantel real para obter recomendações úteis.':db.updated?'Atualizado '+new Date(db.updated).toLocaleString('pt-PT'):''}</span></section>
  ${state.tab==='analise'?renderAnalysis(selection,result):state.tab==='clube'?renderClubPanel(result):state.tab==='plantel'?renderSquad():state.tab==='director'?renderDirector():state.tab==='comparar'?renderCompare():state.tab==='taticas'?renderTactics():state.tab==='desenvolver'?renderDevelopment():state.tab==='adversario'?renderOpponent(result,selection):state.tab==='resultados'?renderOwnMatches(result,selection):state.tab==='investir'?renderInvestments():state.tab==='importar'?renderImportHub():renderSettings()}
 </main>
 <nav class="bottom-nav" aria-label="Menu"><button class="${state.tab==='analise'?'active':''}" data-tab="analise"><b>▦</b>Análise</button><button class="${state.tab==='clube'?'active':''}" data-tab="clube"><b>◈</b>Clube</button><button class="${state.tab==='plantel'?'active':''}" data-tab="plantel"><b>♟</b>Plantel</button><button class="${state.tab==='importar'?'active':''}" data-tab="importar"><b>⇩</b>Importar TM</button><button class="${state.tab==='comparar'?'active':''}" data-tab="comparar"><b>⇄</b>Comparar</button><button class="${state.tab==='taticas'?'active':''}" data-tab="taticas"><b>▤</b>Táticas</button><button class="${state.tab==='desenvolver'?'active':''}" data-tab="desenvolver"><b>↗</b>Treino +</button><button class="${state.tab==='director'?'active':''}" data-tab="director"><b>◆</b>Diretor</button><button class="${state.tab==='investir'?'active':''}" data-tab="investir"><b>€</b>Mercado</button><button class="${state.tab==='adversario'?'active':''}" data-tab="adversario"><b>◉</b>Adversário</button><button class="${state.tab==='definicoes'?'active':''}" data-tab="definicoes"><b>⚙</b>Opções</button></nav>
 <div id="toast" class="toast hidden" role="status"></div>
 ${state.detail?renderDetails():''}
 ${state.edit?renderEdit():''}
  ${state.actualElevenMatch?renderActualElevenModal():''}
 `;
 bindInputFile();
 bindOpponentFile();
}
function badge(n){return `<span class="value ${capScore(n)}">${num(n)}</span>`;}
/** Avisos discretos na Análise; apenas jogadores presentes no plantel atual. */
function renderFormWatchlist(){
 const summary=formWatchlist(db.matchHistory,db.players);
 if(!summary.total)return '';
 const snippets=summary.items.slice(0,3).map(({player,form})=>
  `<div class="form-watch-row"><b>${safe(player.name)}</b><small>${form.lastTwo.map(x=>num(x.rating)+'/10').join(' · ')}</small><small>${form.status==='confirmar-registos'?'Faltam classificações; rever dados':'Rever opção de titularidade'}</small></div>`).join('');
 return `<section class="panel form-watch-panel"><div class="section-head"><div><h2>📉 Acompanhamento do plantel</h2><p>${summary.total} jogadores com duas notas registadas abaixo de 5,0.</p></div><button class="btn" data-tab="resultados">Analisar notas →</button></div>
  ${snippets}
  <p class="tiny">${summary.review} para rever opções · ${summary.incomplete} com lacunas de registo. São alertas de observação, não alterações ao onze nem decisões automáticas.</p>
 </section>`;
}
/** Cartão do clube e comparação das formações usando apenas registos locais. */
function renderClubPanel(formations){
 const info=clubDashboard(db,formations);
 if(info.demo)return `<section class="panel club-card"><h1>◈ Clube</h1>
   <p>Este ecrã utiliza exclusivamente o plantel e os resultados guardados. Os jogadores de demonstração não permitem avaliar o teu clube.</p>
   <button class="btn primary" data-tab="importar">⇩ Importar plantel real</button></section>`;
 const form=info.recentSummary;
 const metric=(label,value,description)=>`<div class="club-metric"><small>${safe(label)}</small><strong>${safe(value)}</strong><small>${safe(description)}</small></div>`;
 const resultLabel={V:'Vitória',E:'Empate',D:'Derrota'};
 return `<section class="panel club-card">
  <div class="section-head"><div><h1>◈ ${safe(info.club||'Clube não identificado')}</h1><p>Indicadores do clube com origem no plantel e nos jogos registados na RJP.</p></div><button class="btn" data-tab="importar">⇩ Importar TM</button></div>
  <div class="club-metrics">
   ${metric('Jogadores no plantel',info.roster,info.availability.available+' disponíveis')}
   ${metric('Índice RJP melhor XI',info.index==null?'—':num(info.index)+'/100',info.best?'Formação: '+info.best.name:'Não existe onze elegível')}
   ${metric('Jogos guardados',info.recordedMatches,'Histórico local, não necessariamente completo')}
   ${metric('Forma últimos 5',form.played?form.points+' / '+(form.played*3)+' pts':'—',form.played?form.wins+' V · '+form.draws+' E · '+form.losses+' D':'Sem resultados registados')}
  </div>
  <p class="tiny">O índice do XI é uma estimativa heurística RJP — não é a pontuação oficial TM, a probabilidade de vencer nem o Club Power de outro projeto.</p>
 </section>
 <section class="panel"><div class="section-head"><div><h2>Últimos jogos registados</h2><p>${form.played?form.gf+' golos marcados · '+form.ga+' sofridos nos '+form.played+' últimos registos':'Não existem partidas confirmadas no histórico local.'}</p></div><button class="btn" data-tab="resultados">Ver resultados</button></div>
 ${info.recent.length?`<div class="club-match-list">${info.recent.map(g=>`<div class="club-match"><span class="club-result club-result-${g.result}" aria-label="${resultLabel[g.result]}">${g.result}</span><div><b>${safe(g.opponent)}</b><small>${safe(g.date)} ${g.venue?'· '+safe(g.venue):''}</small></div><strong>${g.gf}–${g.ga}</strong></div>`).join('')}</div>`:'<p class="muted">Importa um relatório final em «Importar TM → Pós-jogo» para começares o histórico.</p>'}
 <p class="tiny">Os resultados apresentados correspondem aos últimos cinco jogos <b>guardados</b>, não necessariamente aos últimos cinco jogos realizados no Trophy Manager.</p>
 </section>
 <section class="panel"><div class="section-head"><div><h2>Comparar formações</h2><p>Índice do XI, adaptação posicional e diferenças entre alternativas.</p></div><button class="btn" data-tab="analise">Ver análise completa</button></div>
 ${info.formations.length?`<div class="club-formation-list">${info.formations.slice(0,7).map((f,i)=>`<button class="club-formation-row" data-form="${safe(f.name)}">
  <span class="club-rank">${i+1}º</span><div><b>${safe(f.name)}</b><small>${f.outside} jogadores fora de posição natural · adequação média ${num(f.positionFit)}%</small></div>
  <div><strong>${num(f.score)}</strong><small>−${num(f.positionLoss)} adaptação</small></div>
 </button>`).join('')}</div>`:'<p class="warning">Não existem onze jogadores elegíveis para calcular uma comparação credível.</p>'}
 <details class="club-formula"><summary>Como são calculadas estas notas?</summary>
  <p>O índice técnico resulta dos atributos do jogador (escala 0–20) ponderados pelos pesos definidos na RJP para cada posição. É convertido para 0–100.</p>
  <p>O índice ajustado inclui a adequação à posição, um bónus limitado de rotina e o fator de condição quando essa informação está disponível. O melhor onze é escolhido sem repetir jogadores e respeitando as restrições de elegibilidade configuradas.</p>
  <p>A perda por adaptação é a média das diferenças entre índice técnico e índice após adequação posicional. <b>Não</b> mede o efeito da rotina, condição física ou probabilidade de vitória.</p>
  <p>As diferenças são estimativas internas, não fórmulas oficiais nem extraídas do Tactics Pro.</p>
 </details></section>
 <section class="panel"><h2>Referências do melhor onze</h2>
 ${info.top.length?`<div class="club-top-list">${info.top.map(p=>`<div class="club-top-player"><span>${safe(p.playerName)} <small>· ${safe(p.role)}</small></span><strong>${num(p.adjusted)}/100</strong></div>`).join('')}</div>`:'<p class="muted">Importa jogadores elegíveis para apresentar os destaques.</p>'}
 <p class="tiny">Apenas os três índices mais altos do onze otimizado, não os jogadores com melhor nota TM no último encontro.</p>
 </section>
 <section class="panel"><h2>Evolução dos resultados por ano civil</h2>
 ${info.years.length?`<div class="club-year-list">${info.years.map(y=>`<div class="club-year"><b>${safe(y.year)}</b><span>${y.played} jogos · ${y.won} V / ${y.drawn} E / ${y.lost} D</span><span>${y.gf}–${y.ga} golos</span></div>`).join('')}</div>`:'<p class="muted">Ainda sem resultados históricos registados.</p>'}
 <p class="tiny">Agrupamento por <b>ano civil</b>, não por época oficial do TM. Palmarés, estádio e classificação oficial não são inventados nem deduzidos de páginas que não foram importadas.</p>
 </section>`;
}
function renderAnalysis(selected,all){
 if(!selected)return `<section class="panel"><h1>Não foi possível formar onze elegível</h1><p>Para calcular o melhor onze precisas de, pelo menos, 11 jogadores disponíveis, incluindo um guarda-redes e posições compatíveis.</p><button class="btn primary" data-tab="importar">Importar plantel</button><button class="btn" data-tab="plantel">Rever jogadores</button><button class="btn primary" data-action="newTactic">Criar tática personalizada</button><button class="btn" data-tab="resultados">Resultados dos jogos</button></section>`;
 const bench=selected.bench||[];
 const unknown=db.players.filter(p=>foreignStatus(p,db.clubCountry)===null).length;
 const advice=styleAdvice(selected);
 const availability=availabilitySummary(db.players);
 return `
 ${unknown?`<section class="panel quota-alert"><b>⚠ Nacionalidades por confirmar: ${unknown}</b><p>As recomendações são provisórias até completares a nacionalidade ou a classificação de cada jogador no separador Plantel. Não consideramos os desconhecidos como estrangeiros nesta simulação.</p><button class="btn" data-tab="plantel">Classificar jogadores →</button></section>`:''}
 ${duelPanel(selected)}
 ${nextGame(false,selected)}
 ${renderFormWatchlist()}
 <section class="hero"><div class="eyebrow">MOTOR DE DECISÃO · NÃO OFICIAL TM</div><h1>O teu melhor <span>onze</span></h1><p>Comparação de ${all.length} formações, com atribuição global dos jogadores a cada posição.</p><div class="hero-stats"><div><small>Formação recomendada</small><strong>${safe(all[0].name)}</strong></div><div><small>Índice da formação</small><strong>${num(all[0].average)} <sup>/100</sup></strong></div><div><small>Disponíveis</small><strong>${availability.available}</strong></div></div><p class='tiny'>Plantel ${availability.total} · indisponíveis: ${availability.lesionado} por lesão, ${availability.suspenso} por suspensão, ${availability.excluido} excluídos. A contagem segue a mesma regra do onze.</p></section>
 <section class="panel"><div class="section-head"><div><h2>Onze ideal</h2><p>Otimização por qualidade, adaptação, rotina, condição e limite de estrangeiros</p></div></div>
  <label class="form-label" for="formationChoice">Formação a analisar</label><select id="formationChoice" class="select"><option value="auto" ${state.formation==='auto'?'selected':''}>✨ Melhor formação automática</option>${all.map(a=>`<option value="${safe(a.name)}" ${state.formation===a.name?'selected':''}>${safe(a.name)} · ${num(a.average)}</option>`).join('')}</select><div class="row-buttons tactics-cta"><button class="btn primary" data-action="newTactic">＋ Criar tática livre</button><button class="btn" data-tab="taticas">Gerir táticas guardadas</button></div>
  <div class="field"><div class="field-lines"><i></i><i></i><i></i></div>${renderPitch(selected.starters)}</div>
  <div class="scoreline"><span>Rendimento estimado: ${badge(selected.average)}</span><span>${selected.gaps.length?'⚠ '+selected.gaps.length+' posições a melhorar':'✓ Cobertura equilibrada'}</span></div>
  <p class="quota-counter">🌍 ${selected.foreignCount} / ${db.maxForeigners} estrangeiros nos ${selected.starters.length+selected.bench.length} convocados${selected.unknownCount?' · '+selected.unknownCount+' por classificar':''}. <small>Regra de equipa configurável nas Opções.</small></p>
  <div class="tiny">A posição indicada é a da formação, não necessariamente a posição favorita do jogador. Os valores são estimativas próprias, não ratings oficiais.</div>
 </section>
 <section class="gridpanels"><section class="panel"><div class="section-head"><h2>Melhores formações</h2></div><div class="formation-list">${all.slice(0,6).map((r,i)=>`<button data-form="${safe(r.name)}" class="formation-row ${selected.name===r.name?'chosen':''}"><span class="place">${i+1}º</span><strong>${safe(r.name)}</strong><div class="progress"><i style="width:${r.average}%"></i></div>${badge(r.average)}</button>`).join('')}</div></section>
 <section class="panel"><div class="section-head"><h2>Estilo sugerido</h2></div><p class="muted">Adequação ao perfil dos titulares (não é uma previsão do motor TM).</p><div class="styles-list">${advice.map((a,i)=>`<div class="style-row"><div><strong>${i===0?'★ ':''}${safe(a.name)}</strong><small>${safe(a.detail)}</small></div>${badge(a.score)}</div>`).join('')}</div><p class="tip">Mentalidade inicial: <b>${safe(preferredMentality(selected))}</b>. Confirma com a força e estilo do adversário.</p></section></section>
 ${renderFormationComparison(selected,all)}
 ${tacticalPreview(selected)}
 ${renderPregamePlan(selected)}
 <section class="panel"><div class="section-head"><h2>Decisões do treinador</h2></div>
  ${selected.gaps.length?`<p>Posições com maior margem de melhoria:</p><div class="issue-list">${selected.gaps.map(s=>`<div class="issue"><span>⚠ ${safe(s.position)}</span><div><strong>${safe(s.player.name)}</strong><small>Índice ${num(s.score)} · adequação ${Math.round(suitability(s.player,s.position)*100)}%</small></div></div>`).join('')}</div>`:'<p>Não se destacam posições abaixo do limiar indicativo de 55 pontos com esta formação.</p>'}
  <h3>Possíveis mudanças de posição</h3>
  ${renderChangeSummary()}
  <button class="btn" data-tab="comparar">Comparar jogadores e posições →</button><button class="btn primary" data-tab="adversario">◉ Analisar próximo adversário →</button><button class="btn" data-tab="resultados">📊 Avaliação pós-jogo →</button>
  <h3>Banco proposto (até 5 jogadores)</h3><div class="bench">${bench.map(s=>`<button class="mini-player" data-player="${safe(s.player.id)}"><span>${safe(s.player.name)}</span><small>${safe(s.position)} · ${foreignStatus(s.player,db.clubCountry)===true?"Estrangeiro":"Nacional / por confirmar"}</small></button>`).join('')||'<span>Sem suplentes disponíveis.</span>'}</div>
 </section>`;
}
/** Editor completo de 10 posições de campo; alterações são locais até Guardar. */
function newDraft(f=null){return {name:f?.name||'Minha 3-2-3-1-1',positions:f?[...f.positions]:[...FORMATIONS['3-2-3-1-1']]};}
function tacticSummary(positions){const t=positionsByLine(positions);return `${t.D} defesas · ${t.DM} médios defensivos · ${t.M} médios · ${t.OM} médios ofensivos · ${t.F} avançados`;}
function renderDraftPitch(positions){
 const s=positions.map((position,i)=>({position,player:{id:`_draft_${i}`,name:`Jogador ${i}`},score:0}));
 return `<div class="field tactic-pitch"><div class="field-lines"><i></i><i></i><i></i></div>${s.map((slot,i)=>{
  const pt=pitchCoordinates(s)[i];return `<span class="pitch-player draft-slot" style="left:${pt.x}%;top:${pt.y}%"><strong>${i===0?'GR':String(i).padStart(2,'0')}</strong><span class="pitch-pos">${safe(slot.position)}</span></span>`;
 }).join('')}</div>`;
}
function renderTactics(){
 const defs=combinedFormations(db.formations),custom=db.formations;
 const draft=state.tacticDraft;
 return `<section class="panel"><div class="section-head"><div><h1>Táticas personalizadas</h1><p>Cria e guarda qualquer esquema com 1 GR + 10 jogadores de campo.</p></div><button class="btn primary" data-action="newTactic">＋ Nova</button></div>
 <div class="tactic-shortcut"><strong>O teu exemplo: 3-2-3-1-1</strong><small>3 defesas + 2 médios defensivos + 3 médios + 1 médio ofensivo + 1 avançado (e guarda-redes).</small><div class="row-buttons"><button class="btn" data-action="useExample">Usar esta formação</button><button class="btn" data-action="copyExample">Personalizar o exemplo</button></div></div>
 <h2>As minhas táticas <span class="muted">(${custom.length})</span></h2>
 ${custom.length?`<div class="saved-tactics">${custom.map(f=>`<div class="saved-tactic"><div><strong>${safe(f.name)}</strong><small>${safe(tacticSummary(f.positions))}</small></div><div class="row-buttons"><button class="btn tinybtn" data-action="useTactic" data-name="${safe(f.name)}">Analisar</button><button class="btn tinybtn" data-action="editTactic" data-name="${safe(f.name)}">Editar</button><button class="btn tinybtn danger" data-action="deleteTactic" data-name="${safe(f.name)}">Apagar</button></div></div>`).join('')}</div>`:'<p class="muted">Ainda não criaste nenhuma tática. Começa pelo exemplo ou cria a tua.</p>'}
 <div class="row-buttons"><button class="btn" data-action="exportTactics">Exportar táticas (backup)</button><label class="btn upload">Importar táticas <input id="tacticsImportFile" type="file" accept=".json,application/json" hidden /></label></div>
 </section>
 ${draft?`<section class="panel"><div class="section-head"><h2>${state.tacticOrigin?'Editar':'Criar'} tática</h2><button class="btn tinybtn" data-action="cancelTactic">Cancelar</button></div>
 <label class="form-label" for="tacticName">Nome da tática</label><input type="text" id="tacticName" maxlength="45" value="${safe(draft.name)}" placeholder="Ex.: 3-2-3-1-1 ofensivo" />
 <p class="info">O guarda-redes é fixo. Podes escolher livremente as outras 10 posições, incluindo repetições, desde que o esquema faça sentido no TM. Nenhuma alteração é enviada ao jogo.</p>
 <div class="tactic-editor-grid"><div><h3>Distribuição dos 10 jogadores</h3><div class="slot-list">${draft.positions.slice(1).map((pos,i)=>`<label class="slot-row"><span><strong>${i+1}</strong><small>${safe(POSITION_NAMES[pos]||pos)}</small></span><select data-tactic-slot="${i+1}" aria-label="Posição do jogador ${i+1}">${POSITIONS.filter(p=>p!=='GK').map(p=>`<option value="${p}" ${p===pos?'selected':''}>${p} — ${safe(POSITION_NAMES[p])}</option>`).join('')}</select></label>`).join('')}</div></div>
 <div><h3>Pré-visualização</h3>${renderDraftPitch(draft.positions)}<p class="tactic-summary">${safe(tacticSummary(draft.positions))}</p><p class="tiny">O campo apresenta a disposição por linhas. Podes misturar centrais, laterais e alas, incluindo posições repetidas.</p></div></div>
 <div class="row-buttons"><button class="btn primary" data-action="saveTactic">Guardar formação</button><button class="btn" data-action="testDraft">Analisar sem guardar</button></div></section>`:''}
 <section class="panel"><h2>Formações de origem</h2><div class="formation-list">${Object.keys(FORMATIONS).map(n=>`<button class="formation-row" data-action="copyBuiltIn" data-name="${safe(n)}"><strong>${safe(n)}</strong><span class="muted">${safe(tacticSummary(defs[n]))}</span><span>Personalizar →</span></button>`).join('')}</div></section>`;
}

function pitchCoordinates(starters){
 const indexes=new Map();const rows={};
 starters.forEach((s,i)=>{const k=s.position==='GK'?'GK':s.position==='F'?'F':s.position.startsWith('OM')?'OM':s.position.startsWith('DM')?'DM':s.position.startsWith('M')?'M':'D';(rows[k]||=[]).push(i);});
 Object.entries(rows).forEach(([k,arr])=>arr.forEach((i,n)=>indexes.set(i,{x:(n+1)*100/(arr.length+1),y:{GK:87,D:71,DM:55,M:42,OM:29,F:12}[k]})));
 return starters.map((_,i)=>indexes.get(i));
}
function renderPitch(starters){
 const coords=pitchCoordinates(starters);
 return starters.map((s,i)=>{const c=coords[i],n=s.player.name.split(/\s+/);const short=(n.length>1?n[0][0]+'. '+n[n.length-1]:n[0]);return `<button class="pitch-player ${capScore(s.score)}" style="left:${c.x}%;top:${c.y}%" data-player="${safe(s.player.id)}" title="${safe(s.player.name)}"><span class="pitch-score">${Math.round(s.score)}</span><span class="pitch-name">${safe(short)}</span><span class="pitch-pos">${safe(s.position)}</span></button>`;}).join('');
}
function renderDirector(){
 if(db.demo)return '<section class="panel"><h1>Diretor desportivo</h1><p>Importa o plantel real primeiro.</p><button class="btn" data-tab="importar">Importar</button></section>';
 const opts={maxForeigners:db.maxForeigners,clubCountry:db.clubCountry};const profiles=db.directorProfiles||{};const report=directorReport(db.players,db.formations,opts,profiles);const ids=state.saleIds||[];const sim=simulateSales(db.players,ids,db.formations,opts,report.baseline);
 const money=v=>v==null?'Por apurar':Math.round(v).toLocaleString('pt-PT');
 const plan=renewalPlan(db.players,profiles,report.baseline?.starters.map(s=>s.position)||[]);
 return `<section class="panel"><h1>Diretor desportivo</h1><p>Sucessão interna, capitalização e simulação conjunta. Índices próprios, não REC oficial.</p><h2>Plano a três épocas</h2><p>Projeção de idade e cobertura natural; não prevê evolução de atributos nem garante disponibilidade. Idade de revisão: 30 anos.</p>${plan.map(e=>`<details><summary>Época +${e.season}</summary>${e.positions.map(p=>`<p><b>${safe(p.position)}</b> · ${p.risk} · ${p.successors.map(q=>safe(q.name)+" ("+q.age+")").join(", ")||"Sem sucessor"} · Rever: ${p.review.map(q=>safe(q.name)).join(", ")||"—"}</p>`).join("")}</details>`).join("")}<h2>Simular saídas (${ids.length})</h2><p>Formação: ${safe(sim.before?.name||'Indisponível')} · Antes: ${sim.before?num(sim.before.average):'—'} · Depois: ${sim.after?num(sim.after.average):'Sem onze válido'}</p><p>Perda estimada: ${sim.loss==null?'—':num(sim.loss)} · Perda de suplentes: ${sim.benchLoss??'—'}</p>${sim.changes.map(c=>`<p>${safe(c.position)}: ${safe(c.before.name)} → ${safe(c.after.name)}</p>`).join('')}<button class="btn" data-action="directorReset">Limpar simulação</button></section>${report.players.map(r=>`<section class="panel"><h2>${safe(r.player.name)} · ${safe(r.action)}</h2><p>${safe(r.player.fp)} · ${r.player.age} anos · ${safe(r.confidence)}</p><p>Perda no onze: ${r.sim.loss==null?'Sem onze válido':num(r.sim.loss)} · Lucro estimado: ${money(r.profit)}</p>${r.successors.map(x=>`<p><b>${safe(x.position)}</b>: ${x.players.slice(0,3).map(q=>safe(q.player.name)+(q.younger?' (mais jovem)':'')+' '+num(q.score)).join(', ')||'Sem sucessor equivalente'}</p>`).join('')}<p>Reconversões a estudar: ${r.alternative.map(x=>safe(x.position)+' '+num(x.score)).join(', ')||'—'}</p><button class="btn" data-action="directorToggle" data-id="${safe(r.player.id)}">${ids.includes(r.player.id)?'Retirar da simulação':'Simular venda'}</button><details><summary>Valorização a três épocas</summary><p>Cenários com taxas anuais por época introduzidas pelo utilizador, não preços de mercado previstos.</p>${(valuationScenarios(r.meta)||[]).map(v=>`<p>Época +${v.season}: ${money(v.low)} / ${money(v.mid)} / ${money(v.high)}</p>`).join("")||"Sem referência e taxas válidas."}</details><form data-director-id="${safe(r.player.id)}"><label>Desenvolvimento<select name="development" class="select"><option value="">Desconhecido</option><option value="growing" ${r.meta.development==='growing'?'selected':''}>Em evolução</option><option value="complete" ${r.meta.development==='complete'?'selected':''}>Completo</option></select></label>${[['buy','Compra'],['sale','Venda estimada'],['wage','Salário semanal'],['paid','Salários já pagos e outros custos'],['fee','Comissão (%)']].map(([k,l])=>`<label>${l}<input class="select" type="number" min="0" ${k==='fee'?'max="99" step="0.1"':''} name="${k}" value="${safe(r.meta[k]??'')}"></label>`).join('')}${[["lowRate","Variação pessimista por época (%)"],["midRate","Variação central por época (%)"],["highRate","Variação otimista por época (%)"]].map(([k,l])=>`<label>${l}<input class="select" type="number" min="-100" step="0.1" name="${k}" value="${safe(r.meta[k]??"")}"></label>`).join("")}<button class="btn" type="submit">Guardar dados</button></form></section>`).join('')}`;
}

function renderSquad(){
 const rank=rankByPosition(db.players,state.position);
 return `<section class="panel"><div class="section-head"><div><h1>Plantel</h1><p>${db.players.length} jogadores · ordenação por posição</p></div><button class="btn tinybtn" data-action="add">+ Jogador</button></div><label for="roleChoice" class="form-label">Classificar jogadores para:</label><select class="select" id="roleChoice">${POSITIONS.map(p=>`<option value="${p}" ${state.position===p?'selected':''}>${p}</option>`).join('')}</select><div class="player-list">${rank.map((x,i)=>`<button class="player-row" data-player="${safe(x.player.id)}"><span class="row-num">${i+1}</span><div class="player-col"><b>${safe(x.player.name)}</b><small>${safe(x.player.fp)} · ${x.player.age||'?'} anos · ${foreignStatus(x.player,db.clubCountry)===true?"🌍 Estrangeiro":foreignStatus(x.player,db.clubCountry)===false?"Nacional":"⚠ País por confirmar"} · rotina ${x.player.routine}${unavailableReason(x.player)==='lesionado'?' · lesionado':''}</small></div><div class="player-score">${badge(x.score)}<small>adequação ${Math.round(x.adapt*100)}%</small></div></button>`).join('')}</div></section>`;
}
function previewChoice(p){
 const {auto,sides}=identify(p,db.demo?[]:db.players);
 return `<label>A minha equipa<select name="ownSide" required>
 <option value="">Escolher lista</option>${sides.map((s,i)=>`<option value="${i}" ${i===auto?'selected':''}>Lista ${i+1} · ${safe(s.shape)} · ${s.hits} nomes reconhecidos</option>`).join('')}</select></label>
 <p class="tiny">${auto<0?'Escolhe a tua lista. As correspondências com o plantel são insuficientes ou ambíguas.':'Sugestão pelo plantel. Confirma a tua lista antes de guardar.'} Esquemas estimados pelas posições.</p>`;
}
function tacticalPreview(selected){
 const e=linkedPreview(db.opponent);
 if(!e)return '';
 const report=scout(e.predicted,db.demo?[]:db.players,e.side,selected,e.predicted.doubts);
 if(!report)return '';
 const {ours,rival,advice,comparison:c,watch}=report;
 const team=e.predicted.sides[e.side],other=e.predicted.sides[1-e.side];
 const style=selected?styleAdvice(selected)[0]:null;
 const names=rows=>rows.map(x=>safe(x)).join(' · ');
 const change=ours.ids.map((id,i)=>id&&!selected?.starters.some(s=>String(s.player.id)===id)?team.starters[i]:null).filter(Boolean);
 return `<section class="panel"><h2>TM e RJP · ${safe(e.opponent)}</h2>
 <p><b>O teu onze · ${safe(ours.shape)}</b><br>${safe(e.opponent)} · ${safe(rival.shape)}</p>
 <p class="tiny">Esquemas prováveis por linhas. As posições laterais e a qualidade dos jogadores adversários não são conhecidas por esta leitura.</p>
 ${[team,other].map((s,i)=>`<details><summary>${i?safe(e.opponent):'A tua equipa'} · ${s.starters.length} titulares</summary><p>${names(s.starters)}</p><p>Banco · ${names(s.subs)}</p></details>`).join('')}
 ${advice.length?advice.map(t=>`<p>${safe(t)}</p>`).join(''):'<p>Faltam posições para analisar a formação adversária.</p>'}
 ${selected&&!db.demo?`<h3>Proposta RJP · ${safe(selected.name)}</h3>
 <p>${safe(preferredMentality(selected))} · ${safe(style?.name||'Estilo por definir')}</p>
 <p class="tiny">${safe(style?.detail||'')} Proposta pelo plantel e formação selecionada.</p>
 <p>${c.known?c.hits+' dos '+c.known+' titulares identificados também estão no onze RJP.':'Sem correspondências seguras com o plantel.'} ${c.known<11?'A comparação está incompleta.':''}</p>
 ${change.length?`<p>Previstos pelo TM fora do onze RJP · ${names(change)}</p>`:''}
 ${c.extra.length?`<p>Entram na proposta · ${names(c.extra)}</p>`:''}
 ${watch.length?`<p>Confirma a disponibilidade · ${names(watch)}</p>`:''}
 <details><summary>Ver onze e banco RJP</summary>${selected.starters.map(x=>`<p>${safe(x.position)} · ${safe(x.player.name)}</p>`).join('')}<p>Banco · ${names((selected.bench||[]).map(x=>x.player.name))}</p></details>
 ${!e.date?'<p>Confirma a data do jogo ao guardar o plano.</p>':''}`:'<p>Importa um plantel com um onze elegível para comparar.</p>'}
 ${state.tab!=='analise'?'<button class="btn primary" data-tab="analise">Ver análise e guardar plano</button>':''}</section>`;
}
function planPreview(p){
 const s=p.preview;
 if(!s)return '';
 const match=db.matchHistory.find(m=>m.planId===p.id);
 const actual=match?.actualStarters||[];
 const count=players=>{const c=compareXI(s.ids,players);return c.known?c.hits+' de '+c.known+' identificados':'Sem nomes identificados';};
 return `<h3>Antevisão guardada</h3><p>TM · ${safe(s.shape)} contra ${safe(s.rivalShape)}</p>
 <p>Previstos na recomendação · ${count(p.starters)}</p>
 <p>Previstos no onze real · ${actual.length===11?count(actual):'Aguarda o registo dos titulares'}</p>
 <p>A tua lista · ${safe(s.own.join(' · '))}</p><p>Adversário · ${safe(s.other.join(' · '))}</p><p>${safe(s.tactics.join(' · '))}</p>`;
}

function renderPregamePlan(selected){
 const today=new Date().toISOString().slice(0,10);
 const upcoming=db.opponent?.name&&db.opponent?.date&&db.opponent.date>=today?db.opponent:null;
 return `<section class="panel"><div class="section-head"><div><h2>Plano pré-jogo</h2><p>Guarda o onze recomendado antes de jogar e compara-o depois com o resultado.</p></div></div>
 <p>Formação selecionada: <b>${safe(selected.name)}</b> · índice previsto ${num(selected.average)}/100 · 11 titulares.
 Este valor é uma estimativa própria, não uma probabilidade de vencer.</p>
 <form id="pregamePlanForm"><div class="form-grid">
 <label>Próximo adversário<input name="opponent" maxlength="95" placeholder="Clube adversário" value="${safe(upcoming?.name||linkedPreview(db.opponent)?.opponent||'')}" required /></label>
 <label>Data do jogo<input type="date" name="matchDate" min="${today}" value="${safe(upcoming?.date||(linkedPreview(db.opponent)?'':today))}" required /></label>
 </div><button class="btn primary" type="submit">Guardar recomendação e onze</button><button type="button" class="btn" data-action="openTMUpcoming">↗ Consultar próximo Preview no TM</button></form>
 <p class="tiny">O botão abre o início do TM no navegador integrado. Segue Calendário → próximo jogo → Preview → «⇩ Ler antevisão». Depois, confirma o adversário no separador Adversário; a data e o nome confirmados são reutilizados neste plano.</p>
 <p class="tiny">O plano guarda a lista de jogadores e os índices calculados neste momento. Não altera qualquer tática ou jogador no TM.</p></section>`;
}
/** Avaliações individuais por jogo: notas reais TM/10, não índices RJP/100. */
function renderPlayerFormEvolution(){
 const watch=formWatchlist(db.matchHistory,db.players);
 const alerts=watch.items.slice(0,12);
 const inspected=db.players.find(p=>String(p.id)===state.formPlayerId)||db.players[0]||null;
 const individual=inspected?playerFormHistory(db.matchHistory,inspected.id):[];
 const evidenceMatches=db.matchHistory.filter(m=>m.reportEvidence?.ratings?.length);
 const source=evidenceMatches.find(m=>m.id===state.ratingEvidenceMatchId)||evidenceMatches[0]||null;
 const recent=db.matchHistory.flatMap(m=>(m.playerRatings||[]).map(r=>({match:m,r})))
  .sort((a,b)=>b.match.date.localeCompare(a.match.date)).slice(0,20);
 const hasData=db.matchHistory.length&&db.players.length;
 const matchOptions=db.matchHistory.slice(0,100).map(m=>`<option value="${safe(m.id)}">${safe(m.date)} · ${safe(m.opponent)} (${m.gf}–${m.ga})</option>`).join('');
 const playerOptions=db.players.slice().sort((a,b)=>a.name.localeCompare(b.name,'pt'))
  .map(p=>`<option value="${safe(p.id)}">${safe(p.name)} · ${safe(p.fp)}</option>`).join('');
 const alertsHtml=alerts.map(({player,form})=>{
  const rotation=recommendRotation(player,db.players);
  return `<div class="form-alert-entry">
   <div><b>${safe(player.name)}</b><small>${form.lastTwo.map(x=>`${safe(x.date)}: ${num(x.rating)}/10`).join(' · ')}</small><small>Duas últimas classificações registadas abaixo de 5,0.</small></div>
   <div><strong>${form.status==='confirmar-registos'?'Confirmar avaliações em falta':'Rever titularidade'}</strong>
    <small>Posição analisada: ${safe(rotation.position||'sem posição')}</small>
    ${form.gapGames?`<small>⚠ Existem ${form.gapGames} jogos da equipa entre as notas ou posteriores sem classificação deste jogador.${form.missingKnownStarts?' Em '+form.missingKnownStarts+' há confirmação de titularidade sem nota.':''}</small>`:''}
    ${form.status==='rever-titularidade'&&rotation.candidates.length?
     `<small>Opções para comparar: ${rotation.candidates.map(c=>`${safe(c.name)} (${num(c.index)}/100, ${c.indexDifference>=0?'+':''}${num(c.indexDifference)} face ao titular no índice RJP)`).join(' · ')}</small>`
     :`<small>${safe(form.status==='confirmar-registos'?'Regista as avaliações em falta antes de propor alterações.':rotation.reason)}</small>`}
   </div>
   ${form.status==='rever-titularidade'&&rotation.candidates.length?
    `<button type="button" class="btn tinybtn" data-action="compareLowForm" data-playerid="${safe(player.id)}" data-candidateid="${safe(rotation.candidates[0].id)}" data-position="${safe(rotation.position)}">Comparar com ${safe(rotation.candidates[0].name)}</button>`:''}
   <p class="tiny">${safe(form.caveat)} Nenhuma nota do TM determina automaticamente a exclusão do atleta. Os índices RJP (0–100) têm escala diferente das notas TM (0–10).</p>
  </div>`;
 }).join('');
 const latest=recent.map(({match,r})=>`<div class="match-stat"><div><b>${safe(r.playerName)}</b><small>${safe(match.date)} · ${safe(match.opponent)} · ${r.origin==='tm-confirmado'?'captura TM, jogador confirmado':r.origin==='texto-confirmado'?'texto colado, jogador confirmado':'introduzida manualmente'}</small></div><div class="match-result"><b>${num(r.rating)}/10</b><button type="button" class="btn danger tinybtn" data-action="deletePlayerRating" data-id="${safe(match.id)}" data-playerid="${safe(r.playerId)}">Apagar nota</button></div></div>`).join('');
 return `<section class="panel" id="player-form-section"><div class="section-head"><div><h2>📈 Evolução dos jogadores</h2><p>Guarda as notas de cada partida e recebe alertas de rotação.</p></div></div>
  ${alertsHtml||'<p class="muted">Sem alertas confirmados: são necessárias duas notas registadas, de jogos diferentes, ambas abaixo de 5,0.</p>'}
  <p class="tiny">Alertas baseados exclusivamente nos atletas importados no teu plantel. Se houver partidas posteriores ou intermédias sem classificação, a prioridade é completar o histórico — não propor substituições.</p>
  ${hasData?`<form id="matchRatingForm"><div class="form-grid">
    <label>Jogo<select name="matchId" required>${matchOptions}</select></label>
    <label>Jogador<select name="playerId" required>${playerOptions}</select></label>
    <label>Nota no Trophy Manager (0–10)<input name="rating" inputmode="decimal" type="number" step="0.1" min="0" max="10" required placeholder="Ex.: 4,8" /></label>
   </div><button class="btn primary" type="submit">Guardar nota do jogador</button>
   <p class="tiny">Se já existir uma nota deste jogador neste jogo, será substituída após confirmares a nova classificação.</p></form>`: '<p class="muted">Importa primeiro o plantel e regista pelo menos um jogo para começar a acompanhar as notas.</p>'}
  ${source&&db.players.length?`<details class="rating-evidence-import"><summary>Associar notas reconhecidas no relatório (${source.reportEvidence.ratings.length})</summary>
   <p class="tiny">As classificações podem pertencer ao adversário. Escolhe explicitamente o jogador do teu plantel; nunca associamos automaticamente nomes abreviados.</p>
   <form id="matchRatingEvidenceForm"><div class="form-grid">
    <label>Relatório<select id="ratingEvidenceMatch" name="matchId">${evidenceMatches.map(m=>`<option value="${safe(m.id)}" ${m.id===source.id?'selected':''}>${safe(m.date)} · ${safe(m.opponent)}</option>`).join('')}</select></label>
    <label>Nome e nota lidos da página<select name="evidenceIndex">${source.reportEvidence.ratings.map((r,i)=>`<option value="${i}">${safe(r.name)} · ${num(r.rating)}/10</option>`).join('')}</select></label>
    <label>Confirma o jogador<select name="playerId" required><option value="">Selecionar jogador real</option>${playerOptions}</select></label>
   </div><button class="btn primary" type="submit">Guardar classificação confirmada</button></form>
   <p class="tiny">Origem: ${source.reportEvidence.sourceKind==='manual'?'texto colado, não verificado':'captura no domínio oficial do TM'}.</p>
  </details>`:''}
  ${inspected?`<div class="player-form-timeline"><h3>Histórico individual</h3>
   <label>Jogador<select id="formPlayerChoice">${db.players.slice().sort((a,b)=>a.name.localeCompare(b.name,'pt')).map(p=>`<option value="${safe(p.id)}" ${p.id===inspected.id?'selected':''}>${safe(p.name)}</option>`).join('')}</select></label>
   ${individual.length?`<p class="tiny">Média de ${individual.length} notas registadas: ${num(individual.reduce((sum,r)=>sum+r.rating,0)/individual.length)}/10.</p>
    ${individual.slice(0,20).map(r=>`<div class="match-stat"><span>${safe(r.date)} · ${safe(r.opponent)}</span><b>${num(r.rating)}/10</b></div>`).join('')}`:'<p class="muted">Ainda sem avaliações deste jogador.</p>'}
  </div>`:''}
  <details><summary>Classificações anteriores (${recent.length} recentes)</summary>${latest||'<p class="tiny">Nenhuma nota individual registada.</p>'}</details>
  <p class="tiny">As classificações individuais que o importador consiga ler do relatório são apenas sugestões textuais. É necessário identificar o jogador completo antes de guardares a nota.</p>
 </section>`;
}
/** Reconstituição manual dos titulares. Nunca supõe que o onze recomendado foi usado. */
function actualElevenCandidates(match,plan){
 const pool=new Map();
 for(const x of plan.starters)pool.set(String(x.id),{id:String(x.id),name:String(x.name)});
 for(const x of db.players)if(!pool.has(String(x.id)))pool.set(String(x.id),{id:String(x.id),name:String(x.name)});
 for(const x of match.actualStarters||[])pool.set(String(x.id),{id:String(x.id),name:String(x.name)});
 return [...pool.values()];
}
function renderActualElevenModal(){
 const match=db.matchHistory.find(x=>x.id===state.actualElevenMatch);
 const plan=db.matchPlans.find(x=>x.id===match?.planId);
 if(!match||!plan)return '';
 const candidates=actualElevenCandidates(match,plan);
 const imported=state.actualElevenSuggestion?.matchId===match.id?state.actualElevenSuggestion:null;
 const slots=Array.from({length:11},(_,i)=>{
  const actual=match.actualStarters?.[i]?.id||imported?.suggested?.[i]?.id||'';
  return `<label class="actual-eleven-slot"><span>Titular ${i+1}</span><select name="actualPlayer" required><option value="">Selecionar jogador</option>${candidates.map(p=>`<option value="${safe(p.id)}" ${p.id===actual?'selected':''}>${safe(p.name)}</option>`).join('')}</select></label>`;
 }).join('');
 return `<div class="modal-overlay" data-action="closeActualEleven"><form class="modal actual-eleven-modal" id="actualElevenForm" aria-label="Registar titulares utilizados">
  <div class="section-head"><div><h2>Onze efetivamente utilizado</h2><p>${safe(match.date)} · ${safe(match.opponent)}</p></div><button type="button" class="close" data-action="closeActualEleven" aria-label="Fechar">×</button></div>
  <p>Recomendação guardada: <b>${safe(plan.formation)}</b>. Regista os <b>11 titulares reais</b>, sem suplentes que entraram depois.</p>
  <p class="tiny">A ordem não altera a comparação. Seleciona jogadores diferentes. Incluímos os jogadores do plano original mesmo que já não estejam no plantel atual.</p>
  ${imported?`<p class="tip"><b>Captura TM (${imported.source==='dom'?'IDs dos jogadores':'texto'}):</b> ${imported.candidates.length} nomes do plantel encontrados na página. ${safe(imported.note)} ${imported.candidates.length?'Nomes: '+imported.candidates.map(p=>safe(p.name)).join(' · '):'Nenhum jogador identificado; regista manualmente.'}</p>`:''}
  <button type="button" class="btn" data-action="fillActualEleven">Preencher com recomendação (confirmar manualmente)</button>
  <button type="button" class="btn" data-action="importActualElevenTM">⇩ Importar relatório do jogo TM</button><p class="tiny">${!isNative?'Captura direta indisponível na WebApp.':state.nativeDomMatchCapable?'Navegador nativo com leitura DOM dos jogadores disponível.':'A APK instalada ainda não confirma suporte a leitura DOM; podes usar a importação textual. Para os IDs é necessária uma APK 1.10.8 assinada com a mesma chave.'}</p>
 <p class="tiny">Na APK: abre o jogo já realizado e o relatório com os onzes. Na nova APK, toca em «⇩ Jogo» para captar IDs dos jogadores. Numa APK antiga, «⇩ Ler antevisão» apenas recolhe texto. A RJP exige confirmação manual. Sem dados legíveis, usa os seletores abaixo.</p>
  <div class="actual-eleven-grid">${slots}</div>
  <p class="warning">Confirma a equipa e todos os titulares, mesmo que 11 nomes venham pré-selecionados. A leitura DOM exige uma APK nova: uma OTA não atualiza o navegador Android.</p>
  <div class="row-buttons"><button type="submit" class="btn primary">Guardar onze utilizado</button><button type="button" class="btn" data-action="closeActualEleven">Cancelar</button></div>
 </form></div>`;
}
/** Revisão obrigatória dos resultados capturados no TM: nenhum dado é gravado automaticamente. */
function statTable(stats,editable=false){
 return `<h3>Estatísticas das equipas</h3><p class="tiny">Casa à esquerda, visitante à direita. ${editable?'Confirma os valores. Deixa em branco os que desconheces.':'Um traço indica que o dado está em falta.'}</p>
 <table style="width:100%;table-layout:fixed"><thead><tr><th>Casa</th><th>Indicador</th><th>Fora</th></tr></thead><tbody>
 ${Object.entries(postLabels).map(([k,label])=>{
 const cell=side=>editable?`<input aria-label="${label} · ${side==='home'?'casa':'fora'}" type="number" inputmode="numeric" min="0" max="100" name="stat_${k}_${side}" style="width:100%;min-width:0" value="${safe(stats[k]?.[side]??'')}">`:safe(stats[k]?.[side]??'—');
 return `<tr style="text-align:center"><td>${cell('home')}</td><th style="overflow-wrap:anywhere">${label}</th><td>${cell('away')}</td></tr>`;
 }).join('')}</tbody></table>`;
}
function playerLine(r){
 return safe([r.name,r.rating+'/10',r.minutes!=null?r.minutes+' min':'',r.yellow?'🟨 '+r.yellow:'',r.red?'🟥 '+r.red:'',r.goals?'⚽ '+r.goals:'',r.assists?'Assist. '+r.assists:''].filter(Boolean).join(' · '));
}
function ownReport(m){
 const side=m.venue==='casa'?'home':'away';
 const rows=[...(m.playerRatings||[])].sort((a,b)=>a.rating-b.rating);
 const stats=m.reportEvidence?.stats||{};
 const entries=Object.entries(postLabels).filter(([k])=>stats[k]?.[side]!=null);
 const evidence=m.reportEvidence?.ratings||[],ids=suggestions(evidence,db.demo?[]:db.players);
 const missing=ids.filter(id=>id&&!rows.some(r=>r.playerId===id)).length;
 return `<h3>A minha equipa · ${rows.length} notas</h3>
 ${entries.length?`<div class="form-grid">${entries.map(([k,label])=>`<div>${label} <b>${safe(stats[k][side])}</b></div>`).join('')}</div>`:''}
 ${missing?`<p>${missing} notas por confirmar. Usa «Associar notas reconhecidas» em Resultados.</p>`:''}
 ${rows.length?'<p class="tiny">Notas por ordem crescente. A condição do plano é uma referência anterior ao jogo. O treino considera os atributos atuais abaixo de 12/20. São critérios da RJP.</p>':'<p>Ainda não há notas confirmadas. Podes registá-las em Resultados.</p>'}
 ${rows.map(r=>{
 const player=db.demo?null:db.players.find(p=>String(p.id)===r.playerId);
 const info=reviewFitness(m,r,db.matchHistory,db.matchPlans,player);
 const c=info.compare;
 const old=evidence.find((e,i)=>ids[i]===r.playerId&&e.rating===r.rating);
 return `<div style="padding:12px 0;border-top:1px solid #ffffff30">
 <b>${playerLine({...old,...r,name:r.playerName})}</b>
 <p>Condição · ${info.value==null?'sem registo':safe(info.value)+'% ('+info.source+')'}</p>
 ${info.tips.map(t=>`<p>${safe(t)}</p>`).join('')}
 ${info.skills.length?`<p class="tiny">Plantel atual · ${info.skills.map(([k,n])=>k+' '+n+'/20').join(' · ')}</p>`:''}
 ${c?`<p>Média abaixo de 90% · ${num(c.low)} (${c.nLow} jogos)<br>Média a partir de 90% · ${num(c.high)} (${c.nHigh} jogos)</p><p class="tiny">Apenas registos da mesma origem. A diferença não prova a causa.</p>`:''}
 <details><summary>Condição no jogo · registar ou corrigir</summary><form class="fitnessEntry" data-game="${safe(m.id)}" data-pid="${safe(r.playerId)}"><label>Condição antes do apito inicial (%)<input type="number" step="0.1" min="0" max="100" name="fitness" value="${safe(r.fitness??'')}" placeholder="Desconhecida"></label><button class="btn" type="submit">Guardar condição</button></form></details>
 </div>`;
 }).join('')}`;
}
function reportPlayers(r){
 const pool=db.demo?[]:db.players;
 const ids=suggestions(r.ratings,pool);
 return `<h3>A minha equipa · ${ids.filter(Boolean).length} notas identificadas</h3>
 <p class="tiny">Revê as correspondências com o plantel. Desmarca as incorretas antes de guardar. Os nomes ambíguos ficam para associação manual em Resultados.</p>
 ${r.ratings.map((row,i)=>{
 const p=pool.find(x=>ids[i]&&String(x.id)===ids[i]);
 if(!p)return '';
 return `<div style="padding:10px 0"><label style="display:flex;align-items:center;gap:8px"><input style="width:auto" type="checkbox" checked name="link_${i}" value="${safe(p.id)}"><b>${playerLine({...row,name:p.name})}</b></label>
 <label>Condição no jogo (%)<input type="number" min="0" max="100" step="0.1" name="fit_${i}" placeholder="Opcional"></label></div>`;
 }).join('')||'<p>Sem notas associadas com segurança. Confirma o plantel e o texto importado.</p>'}`;
}

function reviewRival(key,input){
 const list=profiles(linkedPreview(db.opponent),db.rivalTeam===db.opponent.name?db.rivalRoster:[]);
 const form=[...document.querySelectorAll('form.rivalProfile')].find(f=>f.dataset.key===key);
 if(!form)throw Error('Abre os perfis do adversário.');
 form.closest('details').open=true;
 form.scrollIntoView({block:'center'});
 const {name,values}=readRival(list,key,input);
 for(const [k,v] of Object.entries(values))form.elements.namedItem(k).value=v;
 form.querySelector('output').textContent='Confirma '+name+' · '+Object.keys(values).map(k=>LABELS[k]+' '+values[k]).join(' · ')+'. Só ficam guardados os atributos da posição escolhida.';
 form.querySelector('textarea').value='';
 notify('Confirma o nome, a posição e os valores antes de guardar.');
}
function profileGuide(op,list,edit,pool,selection,preview){
 if(state.rivalCandidate)return '<p>Confirma o plantel capturado na secção «Previsão do onze adversário» abaixo.</p>';
 const club=!pool.length&&db.profileSkip!==op.name;
 const request=club?`<details><summary>Importar plantel rival (opcional)</summary><p>Abre ${safe(op.name)} e toca em «⇩ Plantel rival». Se falhar, consulta as fichas indicadas abaixo.</p>
 <button type="button" class="btn" data-action="openTMRival">Abrir TM para ver o perfil</button><button type="button" class="btn" data-action="skipClub">Continuar sem plantel</button></details>`:'';
 if(!list.length)return `<p>Para identificar os jogadores prioritários, importa a antevisão com os onzes previstos e confirma o lado da tua equipa.</p><button class="btn" data-action="openImportPreview">Importar</button>${request}`;
 const queue=priorities(list,selection,preview?.observed);
 const item=queue[0]?.x;
 const missing=item?.missing.map(k=>k==='position'?'posição e lado':LABELS[k]).join(', ');
 const next=item?`<h3>Fichas prioritárias · ${queue.length} por consultar</h3>
 <p><b>Consulta ${safe(item.player.name)}</b> · ${safe(missing)}<br>${safe(queue[0].reason)}</p>
 <small>${queue.length>1?'A seguir · '+queue.slice(1).map(c=>safe(c.x.player.name)).join(' · '):'Último pedido prioritário'}</small>
 <p class="tiny">Seleção pelo onze previsto, pelos duelos possíveis e pelos dados disponíveis. Sem atributos, a prioridade é apenas tática.</p>`:
 '<p>Sem novos pedidos prioritários. Podes rever fichas parciais ou adiadas em Adversário.</p>';
 if(!edit)return `${next}<button class="btn" data-tab="adversario">${item?'Registar perfil':'Rever perfis'}</button>${request}`;
 const fields=x=>[...new Set(x.options.flatMap(profileFields))];
 const ordered=[...queue.map(c=>c.x),...list.filter(x=>!queue.some(c=>c.x===x))];
 return `<section><h3>Perfis do adversário</h3>
 <small>${list.filter(x=>!x.missing.length).length} de ${list.length} jogadores de campo com dados suficientes · até 3 pedidos por jogo</small>
 ${next}${request}
 <p class="tiny">No plantel do TM, toca no nome para ver a ficha. Podes preencher só os valores visíveis e deixar os restantes em branco.</p>
 ${ordered.map((x,i)=>`<details ${x===item?'open':''}><summary>${safe(x.player.name)} · ${x.later?'adiado':!x.missing.length?'revisto':preview?.observed?.[x.key]?.position?'parcial':i<queue.length?'prioritário':'opcional'}</summary>
 <form class="rivalProfile" data-key="${safe(x.key)}">
 <button class="btn" type="button" data-action="readRivalTM">Ler perfil no TM</button>
 <p class="tiny">Se aparecer «⇩ Importar perfil do jogador», usa-o. Caso contrário, preenche os campos ou cola o texto da ficha.</p>
 <label>Nome na primeira linha e um atributo por linha<textarea maxlength="25000" placeholder="Nome do jogador&#10;Velocidade 15&#10;Força 12"></textarea></label>
 <button class="btn" type="button" data-action="pasteRival">Analisar perfil colado</button>
 <p><output aria-live="polite"></output></p>
 <label>Posição do adversário<select name="position"><option value="">Escolher</option>${x.options.map(pos=>`<option value="${pos}" ${pos===x.position?'selected':''}>${safe(POSITION_NAMES[pos])}</option>`).join('')}</select></label>
 <div class="form-grid">${fields(x).map(k=>`<label>${safe(LABELS[k])}<input type="number" min="1" max="20" inputmode="numeric" name="${k}" placeholder="1–20" value="${safe(x.player[k]||'')}"></label>`).join('')}</div>
 <button class="btn primary" type="submit">Guardar perfil</button><button type="button" class="btn" data-action="skipProfile" data-key="${safe(x.key)}">Ver mais tarde</button></form></details>`).join('')}</section>`;
}
function centralPanel(selection,opponents,rows){
 const duels=central(selection,opponents,rows,db.matchHistory,db.players);
 const {taker,targets}=deadBalls(selection);
 return `<h3>Duelos no centro</h3>
 ${duels.map(x=>`<p><b>${x.attacking?'Oportunidade':'Atenção'} · ${safe(x.slot.player.name)} contra ${safe(x.rival.player.name)}</b><br>
 ${safe(LABELS[x.k])} ${x.slot.player[x.k]}/20 contra ${safe(LABELS[x.q].toLowerCase())} ${x.rival.player[x.q]}/20. ${safe(x.tip)}</p>
 <small>${safe(x.rival.source)} · hipótese de confronto</small>
 ${x.swap?`<p>Experimenta ${safe(x.swap.name)} no lugar de ${safe(x.slot.player.name)} · ${safe(LABELS[x.k])} ${x.swap[x.k]}/20 e condição ${x.swap.condition}%.</p>
 <button class="btn" data-action="compareLowForm" data-playerid="${safe(x.slot.player.id)}" data-candidateid="${safe(x.swap.id)}" data-position="${safe(x.slot.position)}">Comparar os dois</button>`:''}`).join('')||'<p>Sem diferença de 3 pontos identificada nos duelos disponíveis. Dados em falta ficam fora da análise.</p>'}
 <h3>Bolas paradas · onze proposto</h3>
 <p>${taker?'Executante · '+safe(taker.name)+' ('+taker.set+'/20)':'Sem dados de execução'}</p>
 <p>${targets.length?'Alvos para cabecear · '+targets.map(p=>safe(p.name)+' ('+p.hea+'/20)').join(' e '):'Sem dados de cabeceamento'}</p>`;
}
function updateRivalProfile(key,data){
 const e=linkedPreview(db.opponent);
 if(!e)return;
 const list=profiles(e,db.rivalTeam===db.opponent.name?db.rivalRoster:[]);
 try{
  localStorage.removeItem(RIVAL_REQUEST);
  if(!data.later&&!profileFields(data.position).some(k=>data[k]))throw Error('Indica pelo menos um atributo da posição ou escolhe «Ver mais tarde».');
  saveProfile(e,list.find(x=>x.key===key),data);
  db.profileSkip=db.opponent.name;
  persist();render();
  document.querySelector('.rivalProfile')?.closest('section')?.scrollIntoView({block:'center'});
  notify(data.later?'Perfil adiado.':'Perfil guardado. Duelos atualizados.');
 }catch(err){notify(err.message,true);}
}

function swapPreview(slots,selection,plan,r){
 if(r.diff<3||!selection?.bench?.length)return '';
 const options=duelOptions(slots,selection,plan,r,db.matchHistory);
 const a=r.own,k=r.q;
 if(!options.length)return '<p class="tiny">Sem alternativa no banco que cumpra os critérios de troca para este duelo.</p>';
 const list=rows=>rows.map(t=>safe(t.x.player.name)+' · '+safe(LABELS[t.k])).join(', ');
 return `<details><summary>Simular troca de ${safe(a.name)}</summary>
 <p class="tiny">Cada hipótese parte do onze original. O suplente tem de ganhar pelo menos 2 pontos no atributo, ter condição ≥ 85% e perder no máximo 5 pontos no índice da posição. Também verificamos disponibilidade, adaptação e notas recentes.</p>
 ${options.map(({p,pos,delta,risks,lost,losses,gap,adapted})=>`
 <p><b>${safe(p.name)} · ${safe(POSITION_NAMES[pos])}${adapted?' (adaptado)':''}</b><br>
 ${safe(LABELS[k])} ${a[k]} → ${p[k]}/20 · Condição ${a.condition==null?'?':safe(a.condition)+'%'} → ${safe(p.condition)}%<br>
 Desvantagem de ${r.diff} pontos → ${gap===0?'igualdade':(gap>0?'desvantagem de ':'vantagem de ')+Math.abs(gap)+(Math.abs(gap)===1?' ponto':' pontos')}.<br>
 Índice na posição ${delta>0?'+':''}${num(delta)} pontos.</p>
 ${losses.length?`<p>Perdes em ${losses.slice(0,3).map(q=>safe(LABELS[q].toLowerCase())+' ('+a[q]+' → '+p[q]+')').join(', ')}.</p>`:''}
 ${risks.length?`<p><b>Risco novo ou agravado</b> · ${list(risks)}</p>`:''}
 ${lost.length?`<p>Deixas de ter vantagem clara contra ${list(lost)}.</p>`:''}
 <button type="button" class="btn" data-action="compareLowForm" data-playerid="${safe(a.id)}" data-candidateid="${safe(p.id)}" data-position="${safe(pos)}">Comparar ${safe(a.name)} e ${safe(p.name)}</button>`).join('')}
 </details>`;
}
function opponentBrief(slots,selection,estimated){
 const plan=opponentPlan(slots,selection);
 if(!plan.total)return '';
 const heading='<h3>Pontos fortes e fracos do adversário</h3>';
 if(!plan.evaluated)return heading+'<p>Faltam posições ou atributos para comparar os dois onzes. Consulta as fichas prioritárias.</p>';
 function block(title,rows){
  const entry=r=>`<p><b>${safe(r.x.player.name)} · ${safe(POSITION_NAMES[r.x.position])}</b><br>
   ${safe(LABELS[r.k])} ${r.x.player[r.k]}/20 contra ${safe(r.own.name)} · ${safe(LABELS[r.q])} ${r.own[r.q]}/20.<br>${safe(r.tip)}</p>${swapPreview(slots,selection,plan,r)}`;
  return `<h3>${title}</h3>${rows.slice(0,2).map(entry).join('')||'<p>Sem vantagem clara nos atributos comparados.</p>'}
   ${rows.length>2?`<details><summary>Ver mais ${rows.length-2}</summary>${rows.slice(2).map(entry).join('')}</details>`:''}`;
 }
 return `${heading}<p class="tiny">${estimated?'Onze estimado pela RJP':'Onze previsto no TM'} · ${plan.evaluated} de ${plan.total} jogadores de campo comparados. Diferença mínima de 3/20 nos duelos possíveis. Um jogador pode destacar-se num atributo e perder noutro.</p>
 ${plan.patterns.map(g=>`<p><b>${g[0].sector} rival · ${g[0].diff>0?'vantagem':'fragilidade'} em ${safe(LABELS[g[0].k].toLowerCase())}</b><br>${g.map(r=>safe(r.x.player.name)+' ('+r.x.player[r.k]+'/20)').join(' · ')}</p>`).join('')}
 ${block('A neutralizar',plan.strong)}${block('A explorar',plan.weak)}`;
}
function duelPanel(selection,rival,edit=false){
 const op=db.opponent;
 if(db.demo)return '';
 if(!op.name)return selection?'<section class="panel"><h2>Preparar o próximo jogo</h2><button class="btn" data-action="openImportPreview">Importar</button>'+centralPanel(selection,[],[])+'</section>':'';

 const manual=op.flanks?.date===op.date&&op.flanks?.name===op.name?op.flanks:{};
 const pool=db.rivalTeam===op.name?db.rivalRoster:[];
 const preview=linkedPreview(op);
 let probable=rival?.probable;
 if(pool.length&&!preview&&!rival)probable=predictRival(pool,op.matches,db.formations,{maxForeigners:db.maxForeigners,clubCountry:db.rivalCountry}).probable;
 const list=profiles(preview,pool);
 const opponents=list.length?list.filter(x=>x.position):rivals(pool,preview,pool.length?probable:null);
 const rows=flankReport(selection,opponents,manual,db.matchHistory,db.players);
 const label=k=>k==='L'?'esquerda':'direita';
 return `<section class="panel">${profileGuide(op,list,edit,pool,selection,preview)}
 ${opponentBrief(list.length?list:pool.length&&!preview?probable?.starters||[]:[],selection,!list.length)}
 <h2>Duelos nas alas · ${safe(op.name)}</h2>
 <p class="tiny">Formação RJP · ${safe(selection?.name||'sem onze elegível')}. Uma diferença de 3 pontos em 20 sinaliza um possível desequilíbrio. Os lados são estimados até confirmação.</p>
 ${rows.map(r=>{
 const a=r.slot?.player,b=r.threat?.player,c=r.swap?.p;
 return `<h3>A tua ${label(r.side)} · ${label(r.mirror)} rival</h3>
 ${!a?'<p>Sem cobertura lateral explícita nesta formação. Confirma quem fecha o corredor.</p>':!b?`<p>${safe(a.name)} · falta identificar o adversário e a velocidade.</p>`:r.gap==null?'<p>Falta a velocidade do teu jogador.</p>':`
 <p><b>${safe(a.name)} (${safe(r.slot.position)}) · ${a.pac}/20</b> contra ${safe(b.name)} · ${b.pac}/20</p>
 <small>${safe(r.threat.source)} · velocidade${r.risks.length?' · '+safe(r.risks.join(' · ')):''}</small>
 <p>${r.gap>=3?'Atenção à profundidade. O adversário tem mais '+r.gap+' pontos de velocidade. Evita deixar '+safe(a.name)+' sozinho e pede cobertura ao médio.':r.gap<=-3?'Tens vantagem de velocidade neste duelo. Confirma também a marcação.':'Sem diferença acentuada de velocidade.'}</p>
 ${c?`<p><b>Experimenta ${safe(c.name)} no lugar de ${safe(a.name)}.</b> Velocidade ${c.pac}/20, marcação ${c.mar}/20, desarme ${c.tac}/20 e condição ${c.condition}%. Variação no índice RJP da posição · ${r.swap.delta>=0?'+':''}${num(r.swap.delta)}/100.</p>
 <button class="btn" data-action="compareLowForm" data-playerid="${safe(a.id)}" data-candidateid="${safe(c.id)}" data-position="${safe(r.slot.position)}">Comparar os dois</button>`:r.rotation?`<p>Já existe uma proposta de rotação com ${safe(r.rotation.name)}. Confirma se tem velocidade para este duelo.</p>`:r.gap>=3?'<p>Sem troca segura no banco pelos critérios atuais. Prioriza a cobertura.</p>':''}`}
 ${r.attack?`<p><b>Ataca pela ${label(r.side)}.</b> ${safe(r.attack.wing.name)} (${r.attack.wing.pac}/20) tem vantagem de velocidade sobre ${safe(r.attack.back.name)} (${r.attack.back.pac}/20). Testa passes nas costas do lateral. <small>${safe(r.attack.source)}</small></p>`:''}`;
 }).join('')}
 ${selection?centralPanel(selection,opponents,rows):''}
 ${edit?`${!pool.length&&db.rivalRoster.length?'<button class="btn" data-action="bindDuelClub">Confirmar clube do plantel guardado</button>':''}
 <details><summary>Indicar os alas adversários</summary>
 <p>Escolhe o lado na perspetiva do adversário. Preenche só o que sabes. A observação manual tem prioridade para este jogo.</p>
 <form id="duelForm">${['R','L'].map(k=>`<label>Ala da ${label(k)} rival<input maxlength="70" name="name${k}" value="${safe(manual[k]?.name||'')}"></label><label>Velocidade (1–20)<input type="number" min="1" max="20" name="pace${k}" value="${safe(manual[k]?.pac||'')}"></label>`).join('')}<button class="btn primary">Guardar observações</button></form></details>`:'<button class="btn" data-tab="adversario">Confirmar alas e plantel rival</button>'}
 </section>`;
}

function coachingPanel(selection){
 if(db.demo||!db.matchHistory.length)return '';
 const rows=coach(db.matchHistory,db.players,selection);
 if(!rows.length)return '';
 const renderRow=x=>{
 const a=x.alternative;
 return `<div style="padding:12px 0;border-top:1px solid #ffffff26">
 <b>${safe(x.p.name)} · ${safe(x.pos||'posição por confirmar')}</b>
 <p>${safe(x.action)}</p>
 <small>Condição no plantel · ${x.fitness==null?'desconhecida':x.fitness+'%'}${x.values.length?' · Média '+num(x.average)+'/10 ('+x.values.length+')':''}</small>
 ${x.values.length?`<p class="tiny">Notas da mais antiga à mais recente · ${x.values.slice().reverse().map(v=>num(v)).join(' → ')}</p>`:''}
 ${x.skill?`<p>Treino para ${safe(x.pos)} · ${safe(x.skill.name)} (${x.skill.value}/20)</p>`:''}
 ${a?`<p>Banco · ${safe(a.p.name)} · ${a.fitness==null?'condição por confirmar':a.fitness+'%'} · ${x.delta>=0?'+':''}${num(x.delta)} pontos no índice RJP para esta posição.</p>
 <button type="button" class="btn" data-action="compareLowForm" data-playerid="${safe(x.p.id)}" data-candidateid="${safe(a.p.id)}" data-position="${safe(x.pos)}">Comparar com ${safe(a.p.name)}</button>`:x.slot&&x.priority>=3?'<p>Sem alternativa disponível e compatível no banco proposto.</p>':''}
 </div>`;
 };
 const urgent=rows.filter(x=>x.priority>=3),others=rows.filter(x=>x.priority<3);
 return `<h3>Decisões para o próximo onze</h3>
 <p class="tiny">${safe(selection?.name||'Sem onze elegível')} · até cinco notas confirmadas. Confirma se o plantel está atualizado. Os limiares de 85% de condição e 30 minutos são critérios de rotação da RJP.</p>
 ${urgent.map(renderRow).join('')||'<p>Sem alertas prioritários nos dados disponíveis.</p>'}
 ${others.length?`<details><summary>Forma e treino individual (${others.length})</summary>${others.map(renderRow).join('')}</details>`:''}
 <p class="tiny">Treino sugerido pelo peso do atributo na posição e pela diferença para 12/20. As sugestões não alteram a equipa no TM.</p>`;
}

function nextGame(full=false,selection){
 const [m,previous]=db.matchHistory;
 if(!m)return '';
 const r=m.reportEvidence;
 return `<section class="panel"><h2>Conselhos para o próximo jogo</h2>
 <p>${safe(m.date)} · ${safe(m.opponent)} · ${safe(m.venue)} · ${m.gf}–${m.ga}</p>
 <ul>${postAdvice(m,previous).map(t=>`<li>${safe(t)}</li>`).join('')}</ul>
 <p class="tiny">Sugestões com base nos jogos registados. Confirma o contexto da partida e a disponibilidade dos jogadores no TM.</p>
 ${coachingPanel(selection)}
 ${full?ownReport(m):''}
 ${full?'':'<button class="btn" data-tab="resultados">Consultar relatório e notas</button>'}</section>`;
}


function renderImportedMatchReport(){
 const r=state.reportDraft;
 if(!r)return '';
 const today=new Date().toISOString().slice(0,10);
 const opts=Object.keys(combinedFormations(db.formations));
 const available=db.matchPlans.filter(p=>!db.matchHistory.some(m=>m.planId===p.id));
 const statLabels={possession:'Posse (%)',shots:'Remates',shotsOnTarget:'Remates à baliza',setPieces:'Bolas paradas',yellowCards:'Amarelos',redCards:'Vermelhos'};
 return `<section class="panel match-import-review">
 <div class="section-head"><div><h2>Confirmar relatório importado</h2><p>${r.sourceKind==='manual'?'Texto colado (origem não verificada)':'Captura da página TM'}. Nada será guardado sem a tua confirmação.</p></div><button class="btn" type="button" data-action="discardMatchReport">Descartar</button></div>
 <p class="tip"><b>Equipas na página:</b> ${safe(r.homeTeam||'Casa por confirmar')} — ${safe(r.awayTeam||'Visitante por confirmar')}. <b>Resultado do site:</b> ${r.homeGoals==null?'?':r.homeGoals}–${r.awayGoals==null?'?':r.awayGoals}.</p>
 <form id="matchReportForm"><div class="form-grid">
 <label>Data do jogo<input type="date" name="date" required max="${today}" value="${safe(r.date)}" /></label>
 <label>Adversário<input name="opponent" required maxlength="95" placeholder="Confirma o clube adversário" value="${safe(r.suggestedVenue==='casa'?r.awayTeam:r.suggestedVenue==='fora'?r.homeTeam:'')}" /></label>
 <label>Local (confirmar)<select name="venue" required><option value="" ${!r.suggestedVenue?'selected':''}>Selecionar local</option><option value="casa" ${r.suggestedVenue==='casa'?'selected':''}>Casa</option><option value="fora" ${r.suggestedVenue==='fora'?'selected':''}>Fora</option></select></label>
 <label>Formação efetivamente utilizada<input name="formation" required maxlength="45" list="reportFormations" placeholder="Confirmar no TM"/><datalist id="reportFormations">${opts.map(n=>`<option value="${safe(n)}"></option>`).join('')}</datalist></label>
 <label>Golos equipa da casa<input name="homeGoals" type="number" min="0" max="30" required value="${r.homeGoals??''}"/></label>
 <label>Golos equipa visitante<input name="awayGoals" type="number" min="0" max="30" required value="${r.awayGoals??''}"/></label>
 <label>Plano pré-jogo (facultativo)<select name="planId"><option value="">Não associar</option>${available.map(p=>`<option value="${safe(p.id)}" ${p.matchDate===r.date?'':'disabled'}>${safe(p.matchDate)} · ${safe(p.opponent)} · ${safe(p.formation)}</option>`).join('')}</select></label>
 </div><label>Observações<textarea name="notes" rows="2" maxlength="300" placeholder="Ex.: expulsão, lesões, formação e circunstâncias"></textarea></label>
 <p class="warning">Confirma os números e a identidade do clube. Os titulares continuam a exigir validação própria. Se o jogo foi em campo neutro, utiliza o registo manual.</p>
 <details><summary>Conferir os totais da folha de jogo</summary>${statTable(r.stats,true)}</details>${reportPlayers(r)}
 <button type="submit" class="btn primary">Confirmar e guardar resultado</button></form>
 </section>`;
}
function renderSavedReportEvidence(match){
 if(!match.reportEvidence&&!match.playerRatings?.length)return '';
 return `<details class="match-report-evidence"><summary>Relatório da minha equipa</summary>${ownReport(match)}</details>`;
}
/** Jogos da própria equipa, independentes do observador de adversários. */
function renderOwnMatches(formations,selection){
 const summary=ownMatchSummary(db.matchHistory,{venue:state.reviewVenue,opponentLevel:state.reviewLevel});
 const today=new Date().toISOString().slice(0,10);
 const options=Object.keys(combinedFormations(db.formations));
 const first=formations?.[0]?.name||options[0]||'4-3-3';
 const strengthLabels={desconhecido:'Por classificar',superior:'Mais forte',equivalente:'Força semelhante',inferior:'Mais fraco'};
 const venueLabels={todos:'Todos os locais',casa:'Casa',fora:'Fora',neutro:'Neutro'};
 const levelLabels={todos:'Todos os adversários',...strengthLabels};
 const value=n=>n==null?'—':num(n);
 const rows=summary.formations.map(r=>`<div class="match-stat"><div><b>${safe(r.formation)}</b><small>${r.games} jogos · ${r.wins}V / ${r.draws}E / ${r.losses}D${r.sampleSufficient?'':' · amostra curta'}</small></div><div><b>${value(r.ppg)} pts/jogo</b><small>Saldo ${r.goalsDifference>0?'+':''}${r.goalsDifference} · ${value(r.gdPerGame)} golos/jogo</small></div></div>`).join('');
 const report=evaluateMatchPlans(db.matchPlans,db.matchHistory);
 const usedPlanIds=new Set(db.matchHistory.map(m=>m.planId).filter(Boolean));
 const selectablePlans=db.matchPlans.filter(p=>!usedPlanIds.has(p.id));
 const history=db.matchHistory.map(m=>`<div class="match-stat"><div><b>${safe(m.date)} · ${safe(m.opponent)}</b><small>${safe(m.formation)} · ${safe(m.venue)} · ${m.gf>m.ga?'Vitória':m.gf===m.ga?'Empate':'Derrota'}</small><label class="match-level-label">Força do adversário<select data-match-level="${safe(m.id)}" aria-label="Força do adversário ${safe(m.opponent)}"><option value="desconhecido" ${m.opponentLevel==='desconhecido'?'selected':''}>Por classificar</option><option value="superior" ${m.opponentLevel==='superior'?'selected':''}>Mais forte</option><option value="equivalente" ${m.opponentLevel==='equivalente'?'selected':''}>Força semelhante</option><option value="inferior" ${m.opponentLevel==='inferior'?'selected':''}>Mais fraco</option></select></label>${m.notes?`<small>${safe(m.notes)}</small>`:''}${renderSavedReportEvidence(m)}${m.planId&&db.matchPlans.some(p=>p.id===m.planId)?`<button type="button" class="btn tinybtn" data-action="editActualEleven" data-id="${safe(m.id)}">${m.actualStarters?'Rever 11 titulares':'Registar 11 titulares'}</button>`:''}</div><div class="match-result"><b>${m.gf}–${m.ga}</b><button type="button" class="btn danger tinybtn" data-action="deleteOwnMatch" data-id="${safe(m.id)}">Apagar</button></div></div>`).join('');
 return `<section class="panel"><div class="section-head"><div><h1>Resultados reais</h1><p>Histórico da tua equipa e desempenho observado por formação.</p></div><button class="btn" data-tab="analise">← Análise</button></div>
  <div class="match-kpis"><div><small>Jogos na seleção</small><b>${summary.total.games} / ${summary.allTotal.games}</b></div><div><small>V / E / D</small><b>${summary.total.wins} / ${summary.total.draws} / ${summary.total.losses}</b></div><div><small>Pontos/jogo</small><b>${value(summary.total.ppg)}</b></div><div><small>Golos +/−</small><b>${summary.total.gf} / ${summary.total.ga}</b></div></div>
  <p class="tiny">${summary.classification.known} adversários classificados · ${summary.classification.unknown} por classificar. Os resultados são introduzidos ou importados e confirmados por ti.</p></section>
  ${nextGame(true,selection)}
  ${renderPlayerFormEvolution()}
  <section class="panel"><div class="section-head"><div><h2>Importar relatório pós-jogo</h2><p>Os relatórios e a captura do TM estão no separador Importar TM.</p></div><button class="btn primary" data-action="openImportPost">⇩ Importar Pós-jogo</button></div></section>
  <section class="panel"><h2>Registar jogo terminado</h2><form id="ownMatchForm">
   <div class="form-grid">
    <label>Data do jogo<input type="date" name="date" max="${today}" value="${today}" required /></label>
    <label>Adversário<input name="opponent" maxlength="95" placeholder="Nome do clube" required /></label>
    <label>Formação utilizada<input name="formation" list="knownFormations" value="${safe(first)}" maxlength="45" required /><datalist id="knownFormations">${options.map(n=>`<option value="${safe(n)}"></option>`).join('')}</datalist></label>
    <label>Local<select name="venue"><option value="casa">Casa</option><option value="fora">Fora</option><option value="neutro">Neutro</option></select></label>
    <label>Força estimada do adversário<select name="opponentLevel"><option value="desconhecido">Por classificar</option><option value="superior">Mais forte</option><option value="equivalente">Força semelhante</option><option value="inferior">Mais fraco</option></select></label>
    <label>Plano pré-jogo (facultativo)<select name="planId"><option value="">Sem plano associado</option>${selectablePlans.map(p=>`<option value="${safe(p.id)}">${safe(p.matchDate)} · ${safe(p.opponent)} · ${safe(p.formation)}</option>`).join('')}</select></label>
    <label>Golos marcados<input name="gf" type="number" min="0" max="30" value="0" required /></label>
    <label>Golos sofridos<input name="ga" type="number" min="0" max="30" value="0" required /></label>
   </div>
   <p class="tiny">Associa o plano que realmente preparaste para este jogo; só assim poderemos comparar o recomendado com o utilizado. A força do adversário é uma classificação subjetiva. Se não tiveres fundamento, escolhe «Por classificar».</p>
   <label>Notas (facultativas)<textarea name="notes" rows="2" maxlength="300" placeholder="Rotação, expulsões, lesões e circunstâncias relevantes"></textarea></label>
   <button type="submit" class="btn primary">Guardar resultado</button>
  </form></section>
  <section class="panel"><h2>Auditoria das recomendações</h2>
   <div class="match-kpis"><div><small>Planos guardados</small><b>${report.total}</b></div><div><small>Resultados associados</small><b>${report.linked}</b></div><div><small>Formação seguida</small><b>${report.followed}</b></div><div><small>Formação alterada</small><b>${report.changed}</b></div></div>
   <div class="match-kpis"><div><small>Onzes verificados</small><b>${report.actualCompared}</b></div><div><small>11 jogadores iguais</small><b>${report.actualIdentical}</b></div><div><small>Com alterações</small><b>${report.actualDifferent}</b></div><div><small>Aguarda confirmação</small><b>${report.actualUnverified}</b></div></div>
   ${report.rows.slice(0,8).map(x=>`<div class="match-stat"><div><b>${safe(x.matchDate)} · ${safe(x.opponent)}</b><small>Recomendação: ${safe(x.recommended)} (${num(x.indexAtDecision)}/100) · utilizada: ${safe(x.used)}</small></div><div><b>${safe(x.result)}</b><small>${x.followedFormation?'Formação seguida':'Formação diferente'}</small><small>${x.actualEleven?('Titulares coincidentes: '+x.actualEleven.common+'/11'):'Onze real por confirmar'}</small></div></div>`).join('')||'<p class="muted">Guarda um plano antes do jogo e associa-o ao resultado real.</p>'}
   <div class="actual-eleven-report">${report.rows.slice(0,8).filter(x=>x.actualEleven&&!x.actualEleven.sameEleven).map(x=>`<p class="tiny"><b>${safe(x.matchDate)} · ${safe(x.opponent)}</b> — ${x.actualEleven.changes} ${x.actualEleven.changes===1?'titular diferente':'titulares diferentes'}. Saíram da recomendação: ${x.actualEleven.removed.map(p=>safe(p.name)).join(', ')}. Entraram: ${x.actualEleven.added.map(p=>safe(p.name)).join(', ')}.</p>`).join('')}</div>
   <p class="tiny">${safe(report.note)} O resultado não valida diretamente o índice do motor e não altera as ponderações dos atributos.</p>
   <h3>Planos registados</h3>${db.matchPlans.slice(0,12).map(p=>`<details class="match-plan-entry"><summary><b>${safe(p.matchDate)} · ${safe(p.opponent)}</b><small>${safe(p.formation)} · ${num(p.index)}/100 ${usedPlanIds.has(p.id)?'· associado':'· por associar'}</small></summary><p class="tiny">Onze recomendado: ${p.starters.map(x=>safe(x.name)+' ('+safe(x.position)+')').join(' · ')}</p>${planPreview(p)}${!usedPlanIds.has(p.id)?`<button class="btn danger tinybtn" data-action="deleteMatchPlan" data-id="${safe(p.id)}">Apagar plano</button>`:''}</details>`).join('')||'<p class="muted">Ainda não existem planos pré-jogo.</p>'}
  </section>
  <section class="panel"><h2>Formações utilizadas</h2>
   <div class="form-grid"><label>Local de jogo<select id="reviewVenue">${Object.entries(venueLabels).map(([v,label])=>`<option value="${v}" ${state.reviewVenue===v?'selected':''}>${label}</option>`).join('')}</select></label><label>Força do adversário<select id="reviewLevel">${Object.entries(levelLabels).map(([v,label])=>`<option value="${v}" ${state.reviewLevel===v?'selected':''}>${label}</option>`).join('')}</select></label></div>
   ${rows||'<p class="muted">Sem jogos neste contexto. Altera os filtros ou regista novos resultados.</p>'}
   ${summary.comparison?`<p class="tip"><b>Diferença observada:</b> ${safe(summary.comparison.first)} apresenta mais ${value(summary.comparison.ppgDifference)} pontos/jogo que ${safe(summary.comparison.second)} nesta seleção (${summary.comparison.firstGames} vs ${summary.comparison.secondGames} jogos). Isto não representa vantagem prevista.</p>`:'<p class="muted">Sem duas formações com pelo menos cinco jogos cada nesta seleção. Cinco jogos são apenas um limiar de apresentação, não uma amostra estatisticamente robusta.</p>'}<p class="warning">Resultados descritivos. Mesmo filtrando local e força subjetiva do adversário, não controlamos todas as diferenças entre jogos. Não demonstram causalidade nem alteram automaticamente os pesos do motor tático.</p>
   <p class="tiny">O índice atual do motor não corresponde necessariamente ao plantel e à condição física na data desses jogos.</p></section>
  <section class="panel"><div class="section-head"><div><h2>Histórico</h2><p>${db.matchHistory.length} jogos guardados localmente (máximo 100)</p></div><button class="btn" data-action="backupFull">Exportar backup</button></div>
   ${history||'<p class="muted">Regista o primeiro jogo para iniciar o histórico.</p>'}
  </section>`;
}

function renderFormationComparison(selected,all){
 const alternate=all.find(x=>x.name!==selected.name);
 if(!alternate)return '';
 const insight=compareFormationLineups(selected,alternate);
 if(!insight)return '';
 const fmt=(entry)=>entry.count?num(entry.average)+'/100 ('+entry.count+' jog.)':'—';
 const sectors=insight.sectors.map(row=>'<div class="tactical-sector"><b>'+safe(row.name)+'</b><span>'+fmt(row.current)+' → '+fmt(row.other)+'</span></div>').join('');
 const names=(list)=>list.length?list.map(safe).join(', '):'Nenhuma troca de jogadores';
 const delta=insight.delta>0?'+':'';
 return '<section class="panel"><div class="section-head"><h2>Comparação tática</h2><p>'+safe(selected.name)+' vs '+safe(alternate.name)+'</p></div>'
  +'<p>Variação da média do onze: <b>'+delta+num(insight.delta)+' pontos</b>. Compara a equipa escalada em cada formação.</p>'
  +'<p><b>Entram:</b> '+names(insight.entering)+'</p><p><b>Saem:</b> '+names(insight.leaving)+'</p>'
  +'<h3>Qualidade por setor</h3><div class="tactical-sectors">'+sectors+'</div>'
  +'<p class="tiny">Médias heurísticas dos titulares por setor. Setores com diferente número de jogadores não são diretamente equivalentes. Não representa uma previsão de vitória.</p></section>';
}
function renderChangeSummary(){
 const proposals=teamPositionSuggestions(db.players,{max:4});
 if(!proposals.length)return '<p class="tiny">Não foram identificadas alternativas posicionais com adequação suficiente.</p>';
 return `<div class="suggestion-list">${proposals.map(s=>`<button class="suggestion-row" data-action="inspectSuggestion" data-playerid="${safe(s.player.id)}"><div><b>${safe(s.player.name)}</b><small>${safe(s.from)} → ${safe(s.pos)} · ${safe(POSITION_NAMES[s.pos])}</small></div><span class="change-pill ${s.type==='mudanca'?'improve':'fallback'}">${s.type==='mudanca'?'+':''}${num(s.gain)}</span></button>`).join('')}</div><p class="tiny">Pontuações estimadas no modelo RJP. Valores negativos representam perda esperada face à melhor posição habitual, não uma melhoria.</p>`;
}
function renderCompare(){
 const options=POSITIONS.map(p=>`<option value="${p}" ${state.position===p?'selected':''}>${p} · ${safe(POSITION_NAMES[p])}</option>`).join('');
 const rank=rankByPosition(db.players,state.position).filter(x=>x.score>0);
 const eligible=rank.map(x=>x.player);
 let a=eligible.find(x=>x.id===state.compareA),b=eligible.find(x=>x.id===state.compareB);
 if(!a)a=eligible[0]||null;
 if(!b||a?.id===b.id)b=eligible.find(x=>x.id!==a?.id)||null;
 if(a)state.compareA=a.id;
 if(b)state.compareB=b.id;
 const selectPlayer=(id,control)=>`<label class="form-label" for="${control}">${control==='compareA'?'Jogador A':'Jogador B'}</label><select class="select" id="${control}">${eligible.map(p=>`<option value="${safe(p.id)}" ${p.id===id?'selected':''}>${safe(p.name)} · ${safe(p.fp)}</option>`).join('')}</select>`;
 const result=a&&b?comparePlayersForPosition(a,b,state.position):null;
 const proposals=teamPositionSuggestions(db.players,{max:12});
 return `<section class="panel"><h1>Comparar jogadores</h1><p>Escolhe a posição e dois jogadores. Os índices incluem atributos, adequação posicional, rotina e condição.</p>
 <label class="form-label" for="roleChoice">Posição a comparar</label><select class="select" id="roleChoice">${options}</select>
 ${eligible.length<2?'<p class="warning">São necessários pelo menos dois jogadores aptos nesta posição.</p>':`<div class="compare-pickers"><div>${selectPlayer(a.id,'compareA')}</div><div>${selectPlayer(b.id,'compareB')}</div></div>`}
 ${result?renderHeadToHead(result):''}</section>
 <section class="panel"><div class="section-head"><div><h2>Melhores para ${safe(state.position)}</h2><p>Ranking neste momento</p></div></div>
 <div class="player-list">${rank.slice(0,7).map((x,i)=>`<button class="player-row" data-player="${safe(x.player.id)}"><span class="row-num">${i+1}º</span><div class="player-col"><b>${safe(x.player.name)}</b><small>${safe(x.player.fp)} · adequação ${Math.round(x.adapt*100)}%</small></div>${badge(x.score)}</button>`).join('')||'<p>Sem jogadores disponíveis.</p>'}</div></section>
 <section class="panel"><div class="section-head"><h2>Propostas de mudança de posição</h2></div>
 <p>Alternativas calculadas por perfil técnico e distância à posição habitual. <b>“Melhoria”</b> significa índice superior; <b>“Alternativa”</b> pode reduzir o rendimento mas acrescentar flexibilidade.</p>
 ${proposals.length?`<div class="suggestion-list">${proposals.map(s=>`<button class="suggestion-row" data-action="inspectSuggestion" data-playerid="${safe(s.player.id)}"><div><b>${safe(s.player.name)}</b><small>${safe(s.from)} (${num(s.fromScore)}) → ${safe(s.pos)} (${num(s.score)}) · adequação ${Math.round(s.fit*100)}%</small><span class="reason">${safe(s.reason)}</span></div><span class="change-pill ${s.type==='mudanca'?'improve':'fallback'}">${s.gain>0?'+':''}${num(s.gain)}</span></button>`).join('')}</div>`:'<p>Não há alternativas suficientemente adequadas nos jogadores disponíveis.</p>'}
 <p class="tiny">Estas sugestões não modificam a ficha do TM nem substituem os resultados reais de jogos. Uma posição tática diferente pode não ser aceite com igual eficácia pelo motor do jogo.</p></section>`;
}
function renderHeadToHead(result){
 const {a,b,aScore,bScore,delta,skills}=result;
 const winner=result.winner;
 return `<div class="compare-summary"><div class="compare-person ${winner?.id===a.id?'compare-winner':''}"><small>Jogador A</small><b>${safe(a.name)}</b>${badge(aScore)}<small>Adaptação ${Math.round(result.aFit*100)}% · base ${num(result.aBase)}</small></div><div class="versus">VS</div><div class="compare-person ${winner?.id===b.id?'compare-winner':''}"><small>Jogador B</small><b>${safe(b.name)}</b>${badge(bScore)}<small>Adaptação ${Math.round(result.bFit*100)}% · base ${num(result.bBase)}</small></div></div>
 <p class="comparison-verdict">${winner?`<b>${safe(winner.name)}</b> tem vantagem estimada de <b>${num(Math.abs(delta))} pontos</b> para ${safe(POSITION_NAMES[result.position])}.`:'Os dois apresentam exatamente o mesmo índice nesta posição.'}</p>
 <h3>Atributos mais relevantes nesta posição</h3><div class="skill-compare-head"><span>${safe(a.name)}</span><span>Atributo</span><span>${safe(b.name)}</span></div><div class="skill-comparison">${skills.slice(0,9).map(sk=>`<div class="skill-comparison-row"><b class="${sk.delta>0?'stat-lead':''}">${sk.a}</b><span>${safe(sk.label)}</span><b class="${sk.delta<0?'stat-lead':''}">${sk.b}</b></div>`).join('')}</div><p class="tiny">A vantagem global inclui posição, rotina e condição. Os atributos estão na escala original 0–20.</p>`;
}
/**
 * Entrada única para dados do Trophy Manager.
 * Estado de navegação transitório: não migra nem altera backups antigos.
 */
/** Diagnóstico da última tentativa, apenas em memória. Não guarda HTML ou credenciais. */
function renderImportNotice(){
 const n=state.importNotice;
 if(!n||n.type!==state.importStage)return '';
 const heading=n.kind==='awaiting'?'Aguardar captura TM':n.kind==='failed'?'Importação não concluída':n.kind==='partial'?'Página recebida: confirmação necessária':'Página capturada';
 const source=n.source||{};
 return `<section class="tm-import-notice ${n.kind==='failed'?'tm-import-failed':''}" role="status" aria-live="polite">
  <strong>${safe(heading)}</strong><p>${safe(n.message)}</p>
  ${source.title||source.path?`<p class="tiny">Página: ${safe(source.title||'Trophy Manager')} ${source.path?'· '+safe(source.path):''} · ${source.textLength||0} caracteres legíveis</p>`:''}
  ${n.reviewText?`<details><summary>Ver texto recebido e rever manualmente</summary>
   <p>Seleciona apenas as linhas do próximo jogo. Este texto fica no dispositivo e não entra no diagnóstico.</p>
   <textarea id="tmReviewText" rows="8" aria-label="Texto recebido do TM">${safe(n.reviewText)}</textarea>
   <button class="btn" type="button" data-action="reviewTMCapture">Analisar linhas revistas</button></details>`:''}
  <div class="row-buttons">
   ${n.kind==='failed'?`<button class="btn" type="button" data-action="retryImportTM" data-stage="${n.type}">Tentar novamente</button>`:''}
   ${n.kind==='awaiting'?`<button class="btn" type="button" data-action="cancelImportTM">Cancelar captura</button>`:''}
   ${n.captureText||n.reviewText?'<button class="btn" type="button" data-action="copyPreviewText">Copiar texto capturado</button>':''}
   <button class="btn" type="button" data-action="copyImportDiagnostic">Copiar diagnóstico técnico</button>
   ${n.kind!=='awaiting'?`<button class="btn" type="button" data-action="dismissImportNotice">Fechar aviso</button>`:''}
  </div>
  <p class="tiny">O diagnóstico técnico não inclui clubes, jogadores, resultados, URL da partida, credenciais ou texto do TM. Só será copiado quando carregares no botão.</p>
 </section>`;
}
function renderImportHub(){
 const stage=state.importStage;
 const item=(key,icon,label,meta)=>`<button type="button" class="import-stage ${stage===key?'active':''}" data-action="importStage" data-stage="${key}" aria-pressed="${stage===key}" aria-controls="import-stage-content"><b>${icon} ${label}</b><small>${meta}</small></button>`;
 const counts=`${db.matchHistory.length} jogos registados · ${db.matchPlans.length} planos pré-jogo`;
 return `<section class="panel import-hub-head"><div class="section-head"><div><h1>⇩ Importar TM</h1><p>Escolhe o que queres importar. O pré-jogo e o pós-jogo abrem o Trophy Manager para capturar a página; os dados são revistos antes de guardar.</p></div></div>
  <div class="import-direct-actions" role="group" aria-label="Importar do Trophy Manager">
   <button type="button" class="import-direct import-direct-preview" data-action="importTMPreview"><b>⇩ Importar</b><small>Abre o próximo jogo no TM</small></button>
   <button type="button" class="import-direct import-direct-post" data-action="importTMPost"><b>⚽ ⇩ Importar Pós-jogo</b><small>${isNative&&!state.nativeFocusedImport?'APK antiga: abre o relatório e usa «⇩ Ler antevisão»':'Abre o relatório de um jogo concluído no TM'}</small></button>
   <button type="button" class="import-direct import-direct-roster" data-action="importStage" data-stage="plantel"><b>♟ ⇩ Importar Plantel</b><small>Ver importação dos jogadores</small></button>
  </div>
  <h2 class="import-stage-heading">Consultar e confirmar dados</h2>
  <div class="import-stage-tabs" role="group" aria-label="Ver dados de Pré-jogo, Pós-jogo ou Plantel">
   ${item('preview','📅','Pré-jogo','Preview / colar')}${item('post','⚽','Pós-jogo','Relatório / colar')}${item('plantel','♟','Plantel','Jogadores')}
  </div>
  <p class="tiny">${isNative?(state.nativeFocusedImport?'Navegador preparado para importar o tipo de jogo selecionado.':'APK antiga: «⇩ Ler antevisão» recolhe o texto visível e pode encaminhá-lo para Pós-jogo. Se falhar, utiliza a alternativa por texto copiado.'):'Na WebApp não é possível ler a sessão privada do TM: utiliza os campos de texto colado.'} Os dados só são guardados depois de confirmares.</p>
  ${renderImportNotice()}
 </section>
 <div id="import-stage-content">
 ${stage==='preview'
  ?`${renderPreviewPanel()}<section class="panel"><div class="section-head"><div><h2>Preparar o próximo jogo</h2><p>${safe(db.opponent?.name||'Ainda sem adversário confirmado')}${db.opponent?.date?' · '+safe(db.opponent.date):''}</p></div><button class="btn primary" data-tab="adversario">Analisar adversário →</button></div><p class="tiny">Confirma os dados importados acima antes de comparar formações ou guardar o onze recomendado.</p><button class="btn" data-tab="analise">Ver melhor onze →</button></section>`
  :stage==='post'
   ?`${renderPostgameImport()}<section class="panel"><div class="section-head"><div><h2>Resultados e auditoria</h2><p>${counts}. Consulta titulares, estatísticas e comparação com o plano.</p></div><button class="btn primary" data-tab="resultados">Ver pós-jogo →</button></div>${db.matchHistory.length?`<p class="tiny">Último resultado: ${safe(db.matchHistory[0].date)} · ${safe(db.matchHistory[0].opponent)} — ${db.matchHistory[0].gf}–${db.matchHistory[0].ga}.</p>`:''}</section>`
   :renderImport()}
 </div>`;
}
function renderPostgameImport(){
 const legacy=isNative&&!state.nativeFocusedImport;
 return `${renderImportedMatchReport()}<section class="panel">
  <div class="section-head"><div><h2>⚽ Importar relatório do Trophy Manager</h2><p>Jogo concluído, resultado e estatísticas.</p></div></div>
  <button class="btn primary full" type="button" data-action="importTMPost">⇩ Abrir TM para importar Pós-jogo</button>
  ${legacy?`<p class="warning"><b>Navegador Android antigo identificado.</b> Depois de abrires o relatório final no TM, usa «⇩ Jogo» se existir. Na versão da tua imagem, usa «⇩ Ler antevisão»: esse botão pode enviar o texto visível para análise do Pós-jogo, apesar do nome. Não garantimos que o relatório completo seja capturado.</p>`:
   `<p class="tiny">Na APK atualizada, abre o relatório final e toca em «⇩ IMPORTAR PÓS-JOGO» no navegador. A informação recolhida é apresentada para confirmação antes de guardar.</p>`}
  <div class="tm-post-paste">
   <h3>Alternativa sem instalar outra APK</h3>
   <p class="tiny">Se o botão antigo falhar, copia o <b>texto do relatório final</b> no TM e regressa aqui. Podes colar com um toque, quando o Android permitir acesso à área de transferência, ou colar diretamente no campo.</p>
   <button type="button" class="btn secondary full" data-action="pasteClipboardPost">⇩ Colar texto copiado e analisar</button>
   <label class="form-label" for="matchReportPaste">Texto do relatório final do TM</label>
   <textarea id="matchReportPaste" rows="6" maxlength="30000" placeholder="Resultado, Relatório do Jogo, Relatório dos Jogadores e restantes dados do relatório..."></textarea>
   <button type="button" class="btn" data-action="parsePastedMatchReport">Analisar o texto escrito ou colado</button>
   <p class="tiny">O texto colado é de origem não verificada. Não guarda o resultado automaticamente; confirma adversário, data, resultado e formação antes de guardar.</p>
  </div>
  <p class="warning">Não confundas o marcador em direto com o relatório final. Os 11 titulares só ficam confirmados após validação.</p>
 </section>${renderPlayerFormEvolution()}`;
}
function renderImport(){return `<section class="panel"><h1>Importar plantel</h1><p>Na <b>APK Android</b>, podes abrir o TM dentro da aplicação e recolher os jogadores da página <b>Plantel → Jogadores</b>, mediante toque no botão de importação.</p><button class="btn primary full" data-action="openTM">↗ Abrir Trophy Manager ${isNative?'na APP':'no navegador'}</button><p class="info">${isNative?'No navegador integrado fazes login no TM uma vez. A sessão é independente do Edge. Na página do plantel toca em “Importar plantel”.':'Na versão Web, usa um ficheiro JSON/CSV exportado ou introduz os jogadores manualmente. Não é possível ler a sessão privada do Edge a partir desta página.'}</p></section>
 <section class="panel"><h2>Ficheiro JSON ou CSV</h2><p>Aceita campos TM como <code>id,name,fp,age,asi,rec,routine,str,sta,pac,mar,tac,...</code> (guarda-redes: <code>han,one,ref,ari,jum,com,kic,thr</code>).</p><label class="btn secondary full upload">⇩ Selecionar ficheiro <input type="file" id="importFile" accept=".json,.csv,application/json,text/csv" hidden /></label><label class="form-label" for="jsonInput">Ou cola aqui JSON com <code>players_ar</code> ou um array de jogadores</label><textarea id="jsonInput" rows="5" placeholder='{"players":[{"name":"Exemplo","fp":"M C","pas":14,"tec":15,"wor":13}]}'></textarea><button class="btn" data-action="pasteImport">Analisar texto colado</button></section>
 <section class="panel"><h2>Outras opções</h2><div class="row-buttons"><button class="btn" data-action="add">+ Introduzir jogador</button><button class="btn" data-action="empty">Novo plantel vazio</button><button class="btn" data-action="export">⇧ Guardar backup</button></div><p class="tiny">Dados tratados e guardados no dispositivo. Sem servidor próprio, automações de jogo ou recolha de palavras-passe.</p></section>`;}
/** Treino individual e checklist de mercado: apenas recomendações. */
function renderDevelopment(){
 const view=state.devView;
 const levels=Object.entries(LEVELS).map(([key,value])=>`<option value="${key}" ${state.devLevel===key?'selected':''}>${key==='base'?'Base':key==='competitivo'?'Competitivo':'Elevado'} · alvo ${value}/20</option>`).join('');
 const common=`<section class="panel"><div class="section-head"><div><h1>Desenvolvimento e contratações</h1><p>Recomendações específicas para o teu plantel e para o mercado TM.</p></div></div><div class="dev-tabs"><button class="btn ${view==='treino'?'primary':''}" data-action="devTraining">Treino por jogador</button><button class="btn ${view==='mercado'?'primary':''}" data-action="devMarket">Perfil de contratação</button><button class="btn ${view==='estrelas'?'primary':''}" data-action="devStars">★ Evolução de estrelas</button></div>${view==='estrelas'?'<p class="tiny">Estrelas gerais: referência REC; estrelas individuais: 19 (prata) e 20 (ouro).</p>':`<label class="form-label" for="devLevel">Nível de referência (não oficial)</label><select id="devLevel" class="select">${levels}</select><p class="tiny">Valores de referência à tua escolha, não requisitos ou limites definidos pelo Trophy Manager. Os atributos do TM são de 1 a 20.</p>`}</section>`;
 return common+(view==='treino'?renderTrainingView():view==='estrelas'?renderProgressionView():renderMarketView());
}
function renderTrainingView(){
 if(!db.players.length)return '<section class="panel"><p>Importa primeiro o teu plantel para obter recomendações de treino.</p><button class="btn primary" data-tab="importar">Importar</button></section>';
 let player=db.players.find(p=>p.id===state.devPlayer)||db.players[0];
 if(!state.devPlayer)state.devPlayer=player.id;
 const choices=db.players.map(p=>`<option value="${safe(p.id)}" ${player.id===p.id?'selected':''}>${safe(p.name)} — ${safe(p.fp)}</option>`).join('');
 const provisional=trainingPlan(player);
 const role=state.devRole==='auto'?provisional.bestNatural:state.devRole;
 const plan=trainingPlan(player,role,state.devLevel);
 const posOptions=`<option value="auto" ${state.devRole==='auto'?'selected':''}>Automática: melhor posição estimada (${safe(provisional.bestNatural)})</option>`+POSITIONS.filter(r=>r==='GK' ? player.fp==='GK' : player.fp!=='GK').map(r=>`<option value="${r}" ${state.devRole===r?'selected':''}>${r} · ${safe(POSITION_NAMES[r])}</option>`).join('');
 const row=p=>`<div class="dev-skill-row"><div class="dev-skill-top"><b>${safe(p.label)}</b><span>${p.value===null?'sem dados':`${p.value} / 20`}${p.value!==null?` · alvo ${p.target}`:''}</span></div><div class="dev-meter"><span style="width:${p.value===null?0:p.value*5}%"></span><i style="left:${p.target*5}%"></i></div><small>${safe(p.category)} · ${p.value===null?'não foi recebido este atributo':p.gap?'faltam '+p.gap+' pontos para a meta de referência':'meta atingida'}</small></div>`;
 const proposals=plan.priorities.map((p,i)=>`<div class="dev-priority"><b>${i+1}. ${safe(p.label)}</b><span class="dev-weak">${p.value}/20 → ${p.target}/20</span><small>${safe(p.category)} · peso posicional ${Math.round(p.relativeImportance*100)}%</small></div>`).join('');
 return `<section class="panel"><h2>Plano de treino individual</h2><label class="form-label" for="devPlayer">Jogador</label><select class="select" id="devPlayer">${choices}</select><label class="form-label" for="devRole">Posição a preparar</label><select class="select" id="devRole">${posOptions}</select>
 <div class="dev-overview"><div><small>Posição analisada</small><strong>${safe(plan.positionName)} (${safe(plan.position)})</strong></div><div><small>Índice estimado</small><strong>${num(plan.score)} / 100</strong></div></div>
 ${plan.priorities.length?`<h3>O que treinar primeiro?</h3><div class="dev-priorities">${proposals}</div>`:`<p class="info">Não foram encontrados défices prioritários face à meta escolhida ${plan.missingSkills.length?'nos atributos disponíveis':''}.</p>`}
 ${plan.groups.length?`<p class="tip"><b>Áreas de treino mais úteis:</b> ${plan.groups.slice(0,3).map(g=>safe(g.name)).join(' → ')}. Confirma no TM quais os grupos de treino que trabalham cada atributo.</p>`:''}
 ${plan.missingSkills.length?`<p class="warning">Há ${plan.missingSkills.length} atributos sem dados. Valores zero ou ausentes não são tratados como fraqueza: importa a ficha completa para os avaliar.</p>`:''}
 <h3>Todos os atributos relevantes para ${safe(plan.position)}</h3><div class="dev-skill-grid">${plan.skills.map(row).join('')}</div><p class="tiny">${safe(plan.ageNote)} O ranking de prioridades combina a importância de cada atributo com a diferença para a meta escolhida. Não existe alteração automática de treino no TM.</p>
 <div class="row-buttons"><button class="btn" data-action="viewPlayerDevelopment" data-playerid="${safe(player.id)}">Ficha do jogador</button><button class="btn" data-action="devMarket" data-pos="${safe(plan.position)}">Procurar reforço nesta posição →</button></div></section>`;
}
/** Estimativas só com observações datadas do próprio jogador; sem regressão sobre valores inventados. */
function renderProgressionView(){
 if(!db.players.length)return '<section class="panel"><p>Importa o plantel para começar a guardar a evolução semanal.</p><button class="btn primary" data-tab="importar">Importar plantel</button></section>';
 const player=db.players.find(p=>p.id===state.devPlayer)||db.players[0];
 if(!state.devPlayer)state.devPlayer=player.id;
 const choices=db.players.map(p=>`<option value="${safe(p.id)}" ${player.id===p.id?'selected':''}>${safe(p.name)} — ${safe(p.fp)}</option>`).join('');
 const report=progressionReport(player,db.progressHistory);
 const samples=report.observations;
 const last=samples.at(-1);
 const fmtRec=v=>v==null?'Não disponível':num(v)+' / 10';
 const forecast=f=>f?.status==='estimated'?`<b>${safe(f.text)}</b> <small>Confiança ${safe(f.confidence)} · apenas referência, não data garantida.</small>`:`<span class="muted">${safe(f?.text||'Sem próximo patamar.')}</span>`;
 const overall=report.overall==null?'<p>REC não disponível no plantel importado. Ainda não é possível calcular estrelas gerais.</p>':`<div class="star-overall"><span class="star-giant">★ ${num(report.overall)} / 5</span><small>REC atual ${fmtRec(report.rec)} · conversão comunitária (REC ÷ 2, arredondado de 0,5 em 0,5).</small></div>${report.milestone?`<div class="star-next"><b>Próximo patamar: ${num(report.milestone.stars)} ★</b><small>Limiar estimado de REC: ${num(report.milestone.rec)} / 10</small><p>${forecast(report.overallForecast)}</p>${report.wholeMilestone&&report.wholeMilestone.stars!==report.milestone.stars?`<p class="star-full-note"><b>Próxima estrela inteira: ${num(report.wholeMilestone.stars)} ★</b><br> Limiar REC ${num(report.wholeMilestone.rec)} · ${forecast(report.wholeForecast)}</p>`:''}</div>`:'<p class="tip">Classificação máxima na escala de referência.</p>'}`;
 const skillRows=report.skills.map(s=>`<div class="star-skill"><div class="star-skill-title"><b>${safe(s.label)}</b><span>${s.value==null?'?':s.value}/20</span></div><div class="star-skill-footer"><span class="skill-medal ${s.level==='ouro'?'gold':s.level==='prata'?'silver':''}">${s.level==='ouro'?'★ Ouro (20)':s.level==='prata'?'☆ Prata (19)':'Sem estrela individual'}</span>${s.target?`<small>Próximo objetivo: ${s.target===19?'19 · prata':'20 · ouro'}</small>`:''}</div>${s.forecast?.status==='estimated'?`<small class="star-forecast">${safe(s.forecast.text)} · confiança ${safe(s.forecast.confidence)}</small>`:s.target?`<small class="muted">${safe(s.forecast?.text||'Sem histórico suficiente.')}</small>`:''}</div>`).join('');
 const historyRows=samples.slice(-12).reverse().map(s=>`<div class="star-history-row"><span>${safe(s.date)}</span><span>REC ${fmtRec(s.rec)}</span><span>ASI ${s.asi==null?'—':Number(s.asi).toLocaleString('pt-PT')}</span></div>`).join('');
 const today=new Date().toISOString().slice(0,10);
 return `<section class="panel"><h2>★ Evolução de estrelas</h2><p>Esta área acompanha a <b>classificação geral</b> e os atributos com <b>estrela prateada (19)</b> ou <b>dourada (20)</b>. Os critérios de classificação são referências comunitárias, não fórmulas oficiais do jogo.</p>
 <label class="form-label" for="devPlayer">Jogador a acompanhar</label><select id="devPlayer" class="select">${choices}</select>
 <div class="star-overview"><div><small>Posição mais forte estimada</small><b>${safe(report.role)}</b></div><div><small>Registos guardados</small><b>${samples.length}</b></div></div>
 <h3>1. Estrelas gerais (REC)</h3>${overall}
 <h3>2. Estrelas nos atributos</h3><p class="tiny">Os atributos mais relevantes aparecem primeiro, mas são acompanhados todos os atributos da posição. O progresso fracionário é invisível, por isso uma subida de 18 para 19, ou de 19 para 20, não tem data exata previsível.</p>
 <div class="star-skills">${skillRows}</div>
 <h3>3. Histórico semanal</h3><p>Reimporta o plantel depois dos treinos: a APP guarda automaticamente uma observação por dia. Também podes registar uma observação manual a partir dos atributos atualmente carregados.</p>
 <div class="row-buttons"><label class="form-label">Data da observação<input type="date" id="progressDate" value="${today}" max="${today}" /></label><button class="btn primary" data-action="saveProgress">Guardar observação</button></div>
 ${historyRows?`<div class="star-history">${historyRows}</div>`:'<p class="info">Ainda não há histórico. Guarda a primeira observação e volta a importar os dados após a próxima sessão de treino.</p>'}
 <div class="row-buttons"><button class="btn" data-action="backupFull">⇧ Backup completo com histórico</button><button class="btn" data-tab="importar">⇩ Reimportar plantel</button></div>
 <p class="tiny">Previsões apenas indicativas, com janelas largas, quando há crescimento registado em semanas diferentes. Idade, bloom, potencial, escolha de treino, treinadores e instalações podem alterar o ritmo. Não existe ligação automática aos treinos no TM.</p></section>`;
}
function renderMarketView(){
 const position=POSITIONS.includes(state.devPosition)?state.devPosition:'DC';
 const r=recruitmentProfile(db.players,position,state.devLevel);
 const options=POSITIONS.map(p=>`<option value="${p}" ${p===position?'selected':''}>${p} · ${safe(POSITION_NAMES[p])}</option>`).join('');
 const skills=(list)=>list.map((sk,i)=>`<div class="market-skill"><span><b>${safe(sk.label)}</b><small>Prioridade ${i+1}</small></span><span class="target-num">≥ ${sk.min}/20</span></div>`).join('');
 const shortlist=marketShortlist(db.players,position,state.devLevel);
 return `<section class="panel"><h2>O que procurar ao comprar?</h2><label class="form-label" for="devPosition">Posição pretendida</label><select class="select" id="devPosition">${options}</select><p>Perfil recomendado de <b>${safe(r.positionName)}</b>. Os mínimos abaixo são exemplos de filtro para o mercado baseados no nível de referência escolhido. Podes preferir um jogador com alguns atributos abaixo da meta mas com maior qualidade global.</p>
 <div class="market-two"><div><h3>Atributos indispensáveis</h3><div class="market-list">${skills(r.mandatory)}</div></div><div><h3>Atributos de apoio</h3><div class="market-list">${skills(r.secondary)}</div></div></div>
 <h3>Verificações antes de contratar</h3><div class="dev-checks">${r.notes.map((n,i)=>`<label><input type="checkbox" />${safe(n)}</label>`).join('')}</div>
 <p class="tiny">As caixas são uma lista de verificação visual e não guardam decisões de compra. A aplicação não faz licitações nem altera a equipa no TM.</p></section>
 <section class="panel"><h2>Comparar com os jogadores que já tens</h2>${r.best.length?`<p>Os teus melhores nesta posição são uma referência mais útil do que olhar só para o ASI de um jogador à venda.</p><div class="market-list">${r.best.map((b,i)=>`<div class="market-skill"><span><b>${i+1}º ${safe(b.name)}</b><small>${safe(b.fp)}</small></span>${badge(b.score)}</div>`).join('')}</div>`:'<p>Sem jogadores comparáveis no plantel. Importa ou introduz jogadores para obteres referências.</p>'}
 ${shortlist.length?`<h3>Áreas a melhorar nos atuais jogadores</h3>${shortlist.slice(0,3).map(x=>`<div class="market-skill"><span><b>${safe(x.player.name)}</b><small>${x.importantBelow.length?safe(x.importantBelow.slice(0,4).join(', ')):'Principais atributos dentro dos valores de referência'}</small></span>${badge(x.score)}</div>`).join('')}`:''}
 <button class="btn" data-action="devTraining" >Analisar treino dos jogadores →</button></section>`;
}
/** Mercado: base local e cenários introduzidos pelo utilizador; sem preços automáticos ou licitações. */
function renderInvestments(){
 const money=v=>Number(v||0).toLocaleString('pt-PT',{maximumFractionDigits:0});
 const list=db.investments||[];
 const reports=list.map(c=>investmentAnalysis(c));
 const cards=reports.map(({candidate:c,best,favourite,compatible,economy,bid,scout,decision,notes,discount,target,training,positions,technical})=>{
  const impact=candidateSquadImpact(c,db.demo?[]:db.players);
  const upgrades=impact.roles.filter(x=>x.improvement!==null&&x.improvement>=3&&x.fit>=70).slice(0,3);
  const comparisons=impact.roles.filter(x=>x.benchmark&&x.fit>=70).slice(0,4);
  const safeId=safe(c.id);
  const future=economy.mid?`${economy.mid.net>=0?'+':''}${money(economy.mid.net)} · ROI ${economy.mid.roi==null?'—':num(economy.mid.roi)+'%'}`:'Sem estimativa de venda';
  return `<article class="market-invest-card">
   <div class="section-head"><div><h3>${safe(c.name)}</h3><p>${safe(c.fp)} · ${c.age||'?'} anos · compra ${money(c.buy)}</p></div><span class="change-pill">${safe(decision)}</span></div>
   <div class="market-invest-metrics"><div><small>Melhor posição estimada</small><b>${best?safe(best.pos)+' · '+num(best.effective)+'/100':'Sem atributos'}</b></div><div><small>Origem / favorita</small><b>${favourite?safe(favourite.pos)+' · '+num(favourite.effective)+'/100':'Por confirmar'}</b></div><div><small>Ponto de equilíbrio</small><b>${economy.breakEven===null?'Sem valor':money(economy.breakEven)}</b></div><div><small>Lucro previsto na revenda</small><b class="${economy.mid?.net>=0?'potential-profit':'potential-loss'}">${future}</b></div></div>
   <div class="market-invest-metrics"><div><small>Preço ideal de compra</small><b>${bid.ideal===null?'Sem estimativa':money(bid.ideal)}</b></div><div><small>Licitação máxima · ROI ${num(c.targetRoi)}%</small><b>${bid.maximum===null?'Sem estimativa':money(bid.maximum)}</b></div><div><small>Teto sem prejuízo</small><b>${bid.breakEven===null?'Sem estimativa':money(bid.breakEven)}</b></div></div>
   <div class="market-invest-metrics"><div><small>Fecho do leilão</small><b>${safe(c.auctionDate||'Por confirmar')}</b></div><div><small>Data prevista de revenda</small><b>${safe(c.resaleDate||'Por definir')}</b></div><div><small>Valor bruto previsto de venda</small><b>${c.saleMid?money(c.saleMid):'Sem estimativa'}</b></div></div>
   <p class="tip"><b>${safe(bid.status)}</b> · ${safe(bid.basis||'Introduz um cenário de revenda')} · Confiança: ${safe(bid.confidence||'Insuficiente')} · estimativa condicionada aos custos e referência de mercado.</p>
   <div class="market-squad-comparison"><h4>Características e reconversão posicional</h4>
   <p class="tiny">ASI: ${c.asi||'—'} · REC: ${c.rec||'—'} · Rotina: ${c.routine||'—'}</p>
   <div class="market-list">${positions.slice(0,5).map(p=>`<div class="market-skill"><span><b>${safe(p.pos)} · ${safe(p.label)}</b><small>${p.natural?'Natural':'Alternativa'} · adaptação estimada ${Math.round(p.fit*100)}%</small></span><b>${num(p.effective)}/100</b></div>`).join('')}</div>
   ${technical&&favourite&&technical.technical>favourite.technical?`<p class="tip"><b>Reconversão a estudar: ${safe(technical.pos)}</b> · índice técnico ${num(technical.technical)} contra ${num(favourite.technical)} na posição natural. ${technical.fit<.7?'Compatibilidade baixa: não recomendar como titular imediato.':'Testar adequação e treino antes de decidir.'}</p>`:'<p class="tiny">Sem vantagem técnica demonstrada para reconversão.</p>'}
   <details><summary>Atributos importados</summary><div class="market-list">${[...new Set(parsePositions(c.fp).includes('GK')?GK_SKILLS:OUT_SKILLS)].map(k=>`<div class="market-skill"><span>${safe(LABELS[k]||k)}</span><b>${c[k]||'—'}</b></div>`).join('')}</div></details>
   </div>
   <div class="market-squad-comparison"><h4>Relatório do olheiro</h4><p class="tiny">Potencial: ${c.scoutPotential??'Desconhecido'} · ${safe(scout.confidence)}</p>${scout.risks.map(x=>`<p class="tiny">${safe(x)}</p>`).join('')}${scout.avoidGrowthInvestment?'<p class="warning"><b>Não recomendado para investimento em evolução.</b> O teto financeiro não é autorização de compra; confirma o relatório.</p>':''}</div>
   <div class="market-squad-comparison"><h4>Impacto na tua equipa · 3-2-3-1-1</h4>
   ${db.demo?'<p class="tiny">Importa o teu plantel real para obter comparações.</p>':
    upgrades.length?`<p class="tip"><b>Pode melhorar o onze:</b> ${upgrades.map(x=>safe(x.pos)+' (+ '+num(x.improvement)+' pontos face ao jogador de referência)').join(' · ')}</p>`:
    '<p class="tiny">Sem melhoria clara de titularidade nesta análise posicional. Pode ser útil para rotação ou desenvolvimento.</p>'}
   ${comparisons.map(x=>`<p class="tiny"><b>${safe(x.pos)}</b> · candidato ${num(x.candidateScore)} / 100 · referência ${safe(x.benchmark.name)} ${num(x.benchmark.score)} / 100 · diferença ${x.improvement>0?'+':''}${num(x.improvement)} · compatibilidade ${x.fit}%</p>`).join('')}
   <p class="tiny">Comparação heurística por posição. A mudança de posição favorita não é garantida e o efeito no onze global precisa de validação.</p></div>
   ${discount!=null?`<p class="tip">Referência de anúncios comparáveis: ${money(c.comparablePrice)} · diferença ${discount>0?'-':''}${num(Math.abs(discount))}% ${discount>0?'abaixo':discount<0?'acima':'igual'} ao comparável introduzido.</p>`:''}
   ${training?.priorities?.length?`<p class="tiny"><b>Treino proposto para ${safe(training.position)}:</b> ${training.priorities.slice(0,3).map(p=>safe(p.label)).join(' · ')}.</p>`:''}
   ${compatible.length?`<p class="tiny">Alternativas posicionais tecnicamente compatíveis: ${compatible.map(v=>`${safe(v.pos)} (${Math.round(v.fit*100)}%)`).join(' · ')}. A posição oficial do TM não é alterada.</p>`:''}
   ${notes.length?`<p class="tiny">${notes.map(safe).join(' ')}</p>`:''}
   ${c.notes?`<p class="tiny"><b>Notas:</b> ${safe(c.notes)}</p>`:''}
   ${c.url.startsWith('https://trophymanager.com/')?`<p><a href="${safe(c.url)}" target="_blank" rel="noopener noreferrer">Ver jogador no TM ↗</a></p>`:''}
   <div class="row-buttons"><button type="button" class="btn" data-action="investmentEdit" data-id="${safeId}">Editar simulação</button><button type="button" class="btn danger" data-action="investmentDelete" data-id="${safeId}">Remover</button></div>
  </article>`;
 }).join('');
 const current=state.investmentEdit==='new'?(state.marketDraft||{}):list.find(x=>x.id===state.investmentEdit);
 const fields=[...new Set([...OUT_SKILLS,...GK_SKILLS])];
 const input=(key,title,extra='')=>`<label>${safe(title)}<input name="${key}" value="${safe(current?.[key]??'')}" ${extra} /></label>`;
 const attrs=fields.map(k=>`<label>${safe(LABELS[k]||k)}<input type="number" min="0" max="20" step="1" name="${k}" value="${current?.[k]??''}" /></label>`).join('');
 const form=current!==undefined?`<section class="panel"><h2>${state.investmentEdit==='new'?'Adicionar candidato':'Editar candidato'}</h2><p class="tiny">Atributos reais do TM quando disponíveis. Não é necessário preencher todos, mas análises incompletas são sinalizadas.</p><form id="investmentForm">
 <div class="form-grid">${input('name','Nome do jogador','required maxlength="95"')}${input('fp','Posição favorita (ex.: M C, D L, F)','required maxlength="60"')}${input('age','Idade','type="number" min="0" max="50"')}${input('routine','Rotina','type="number" min="0" max="200"')}${input('rec','REC','type="number" min="0" max="10" step="0.01"')}${input('asi','ASI','type="number" min="0"')}${input('auctionDate','Data de fecho do leilão','type="date"')}${input('resaleDate','Data prevista de revenda','type="date"')}${input('buy','Licitação atual / preço de compra','type="number" min="0"')}${input('comparablePrice','Preço observado de comparáveis','type="number" min="0"')}${input('wage','Salário semanal','type="number" min="0"')}${input('weeks','Semanas até à venda','type="number" min="1" max="520"')}${input('targetRoi','Rentabilidade mínima (%) · padrão 20','type="number" min="0" max="1000" step="0.1"')}${input('feePct','Comissões/custos da venda (%)','type="number" min="0" max="100" step="0.1"')}${input('otherCosts','Outros custos','type="number" min="0"')}${input('saleLow','Venda pessimista (estimativa tua)','type="number" min="0"')}${input('saleMid','Venda provável (estimativa tua)','type="number" min="0"')}${input('saleHigh','Venda otimista (estimativa tua)','type="number" min="0"')}${input('url','Ligação ao jogador no TM','type="url" maxlength="500"')}</div>
 <details open><summary>Relatório do olheiro</summary><div class="form-grid">${input('scoutPotential','Potencial (1–20)','type="number" min="1" max="20"')}${input('scoutProfessionalism','Profissionalismo (1–5)','type="number" min="1" max="5"')}${input('scoutYouth','Competência Jovens do olheiro','type="number" min="1" max="20"')}${input('scoutDevelopmentSkill','Competência Desenvolvimento do olheiro','type="number" min="1" max="20"')}
${[['scoutDevelopment','Desenvolvimento',[['','Desconhecido'],['early','Inicial'],['middle','Intermédio'],['nearComplete','Quase completo'],['complete','Completo']]],['scoutBloom','Explosão',[['','Desconhecida'],['before','Antes'],['middle','A meio'],['after','Depois']]]].map(([k,label,opts])=>`<label>${label}<select name="${k}">${opts.map(([v,t])=>`<option value="${v}" ${current?.[k]===v?'selected':''}>${t}</option>`).join('')}</select></label>`).join('')}</div></details>
 <label class="form-label">Posição-alvo para treino / valorização<select name="targetPosition" class="select"><option value="">A sugerida pela APP</option>${POSITIONS.map(pos=>`<option value="${pos}" ${current?.targetPosition===pos?'selected':''}>${pos} · ${safe(POSITION_NAMES[pos])}</option>`).join('')}</select></label>
 <label class="form-label">Notas do scout<textarea name="notes" rows="3" maxlength="600">${safe(current?.notes||'')}</textarea></label>
 <details class="market-attributes" ${state.investmentEdit==='new'?'open':''}><summary>Atributos do jogador (0–20)</summary><div class="skill-input-grid">${attrs}</div></details>
 <div class="row-buttons"><button type="submit" class="btn primary">Guardar análise</button><button type="button" class="btn" data-action="investmentCancel">Cancelar</button></div></form></section>`:'';
 return `<section class="panel"><h1>Mercado · Compra e valorização</h1><p>Compara jogadores à venda com o teu plantel, identifica posições alternativas e calcula margens de revenda. <b>Não são preços ou datas previstas pelo TM:</b> introduces cenários com base em anúncios e negócios comparáveis.</p>
 <div class="row-buttons"><button class="btn primary" data-action="investmentNew">＋ Introduzir jogador</button><button class="btn" data-action="openTMMarket">↗ Abrir mercado TM</button><button class="btn" data-action="backupFull">⇧ Backup de oportunidades</button></div>
 <label class="form-label">Importar jogador para análise (JSON ou CSV)<input id="marketImportFile" type="file" accept=".json,.csv,application/json,text/csv" /></label><textarea id="marketPaste" rows="3" placeholder="Cola a ficha do jogador em JSON ou CSV"></textarea><button class="btn primary" data-action="marketImport">⇩ Importar jogador</button>
 <p class="info">Sem acesso automático ao mercado e sem licitações. Guarda jogadores da lista de transferências para acompanhar preços e decidir comprar, treinar ou vender.</p></section>
 ${form}
 <section class="panel"><div class="section-head"><div><h2>Lista de oportunidades</h2><p>${list.length} candidatos guardados apenas no teu dispositivo</p></div></div>
 ${cards||'<p>Sem jogadores em análise. Adiciona um candidato com os atributos e o preço pedido no TM.</p>'}</section>
 <section class="panel"><h2>Como avaliar um investimento</h2><p><b>Qualidade atual:</b> índice técnico ponderado e compatibilidade com cada posição. <b>Revalorização:</b> treino, idade, evolução real e procura observada. <b>Rentabilidade:</b> venda líquida menos aquisição, salários, comissão e despesas.</p><p class="warning">A posição favorita só muda se o próprio TM permitir e confirmar essa operação. Não estimamos evolução do potencial oculto, nem garantimos lucros ou preços futuros. A regra de revenda e os custos devem ser confirmados antes de licitar.</p></section>`;
}
/** Observador: apenas dados fornecidos pelo treinador, sem recolha automática de perfis privados. */
function optionsHtml(values,current){return values.map(v=>`<option value="${safe(v)}" ${v===current?'selected':''}>${safe(v)}</option>`).join('');}
function renderPreviewPanel(){
 const p=state.importNotice?.type==='preview'&&['failed','awaiting'].includes(state.importNotice.kind)?null:db.preview;
 return `<section class="panel"><h2>📅 Calendário / Preview do próximo jogo</h2>
 <p>Abre o próximo jogo no navegador integrado. Quando estiveres na página <b>Preview</b>, toca em «⇩ Importar Pré-jogo» (ou «⇩ Preview» numa APK antiga). A leitura regressa à RJP para confirmares o adversário.</p>
 <button class="btn primary full" data-action="importTMPreview">⇩ Importar</button>
 <p class="tiny">${isNative?'A captura exige um toque teu no navegador integrado. O texto é analisado localmente; confirma sempre o adversário antes de gravar.':'Na WebApp, não podemos ler o Edge. Abre o preview no Edge, copia o texto e cola-o abaixo.'}</p>
 <label class="form-label" for="previewPaste">Importação alternativa: colar o texto da antevisão ou do calendário</label>
 <textarea id="previewPaste" rows="3" placeholder="Cola o texto visível do Preview do Trophy Manager..."></textarea>
 <button class="btn" data-action="parsePreviewText">Analisar texto colado</button>
 ${p?`<div class="preview-read"><h3>Informação capturada — por confirmar</h3>
 ${p.countdown?`<p><b>Tempo até ao início quando captaste a página</b> · ${safe(p.countdown)}${p.date?'':' — confirma a data no calendário do TM.'}</p>`:''}
 ${p.loading?'<p role="status"><b>O jogo ainda estava a carregar.</b> Volta a abrir o pré-jogo e espera até aparecer a data da partida antes de tocar em «Ler antevisão».</p>':''}
 <p><b>Origem:</b> ${safe(p.title||'Página TM')} · <b>Identificação:</b> ${safe(p.confidence)}</p>
 ${p.indicators?.length?`<p><b>Referências encontradas:</b> ${p.indicators.map(x=>safe(x)).join(' • ')}</p>`:''}
 ${p.predicted?`<section><h3>Onzes previstos</h3>
 <p class="tiny">Listas pela ordem da página. Confirma a que equipa pertence cada uma.</p>
 ${p.predicted.tactics.map(t=>`<p>${safe(t)}</p>`).join('')}
 ${p.predicted.doubts.length?`<p>Em dúvida (a confirmar) · ${safe(p.predicted.doubts.join(' / '))}</p>`:''}
 ${p.predicted.sides.map((side,i)=>`<details><summary>Lista ${i+1} · ${side.starters.length}/11 titulares · ${side.subs.length} suplentes</summary>
 <ul>${side.starters.map(v=>`<li>${safe(v)}</li>`).join('')}</ul>
 ${side.subs.length?`<p>Suplentes · ${safe(side.subs.join(' · '))}</p>`:''}</details>`).join('')}
 </section>`:''}
 <form id="previewConfirmForm">${p.predicted?previewChoice(p.predicted):''}<div class="form-grid"><label>Adversário<input name="name" maxlength="110" required value="${safe(p.opponent)}" placeholder="Confirma o nome no TM" /></label>
 <label>Data do jogo<input name="date" type="date" value="${safe(p.date)}" /></label>
 <label>Local<select name="venue">${optionsHtml(['desconhecido','casa','fora'],p.venue||'desconhecido')}</select></label></div>
 <label class="form-label">Observação do preview (facultativa)<input name="notes" maxlength="350" placeholder="Acrescenta apenas informações confirmadas" /></label>
 <button class="btn primary full" type="submit">✓ Confirmar adversário e preparar jogo</button>
 </form><details><summary>Ver trecho da página importada</summary><pre class="preview-raw">${safe(p.excerpt)}</pre></details>
 <p class="tiny">A captura não constitui prova das táticas recentes. Para propostas táticas com maior fundamento, importa também os últimos jogos do adversário.</p></div>`:''}
 </section>`;
}
function renderOpponent(formations,selection){
 const op=db.opponent;
 const scout=scoutNextMatch(op,formations,'3-2-3-1-1');
 const t=scout.trends;
 const strongest=scout.choices[0];
 const recommend=scout.recommendation;
 const positions=(recommend?.formation.starters||[]).filter(s=>s.position!=='GK');
 const dangerous=op.notes.trim();
 const rival=predictRival(db.rivalRoster,op.matches,db.formations,{maxForeigners:db.maxForeigners,clubCountry:db.rivalCountry,preferredFormation:t.formations[0]?.name});
 const strengths=compareWithRival(recommend?.formation||formations[0],rival);
 const rivalPlan=rivalGamePlan(recommend?.formation||formations[0],rival,t);
 return `${duelPanel(selection,rival,true)}${tacticalPreview(selection)}<section class="panel"><div class="section-head"><div><h2>Antevisão do próximo jogo</h2><p>O Preview e a importação estão centralizados no separador Importar TM.</p></div><button class="btn primary" data-action="openImportPreview">⇩ Importar</button></div></section><section class="panel"><div class="section-head"><div><h1>◉ Observador de adversários</h1><p>Prepara o próximo jogo sem alterar nada no Trophy Manager.</p></div></div>
 <div class="opponent-summary"><div><small>Próximo adversário</small><strong>${safe(op.name)||'Ainda por definir'}</strong></div><div><small>Jogos analisados</small><strong>${t.n} / 15</strong></div><div><small>Confiança</small><strong>${safe(t.confidence)}</strong></div></div>
 <div class="form-grid"><label>Nome do adversário<input id="opponentName" maxlength="110" value="${safe(op.name)}" placeholder="Clube adversário" /></label><label>Data do próximo jogo<input id="opponentDate" type="date" value="${safe(op.date)}" /></label><label>O próximo jogo é<select id="opponentVenue">${optionsHtml(['casa','fora'],op.venue)}</select></label></div>
 <label class="form-label">Observações adicionais (ex.: jogador perigoso, ausências, ponto fraco)<textarea id="opponentNotes" rows="2" maxlength="350">${safe(op.notes)}</textarea></label>
 <p class="tiny">O preview pode identificar o próximo adversário; os últimos jogos continuam a exigir registos ou JSON. A APP nunca altera o TM automaticamente.</p>
 </section>
 <section class="panel"><h2>🔎 Previsão do onze adversário</h2>
 <p>Entra no clube adversário pelo navegador TM integrado e procura a página do plantel. Toca em <b>⇩ Plantel rival</b> para tentar importar os atributos públicos que essa página disponibilize. Caso não estejam acessíveis, podes importar um ficheiro JSON com os jogadores.</p>
 <button class="btn primary full" data-action="openTMRival">↗ Abrir TM e procurar o clube adversário</button>
 <div class="row-buttons"><label class="btn upload">⇩ Importar jogadores rivais JSON<input id="rivalImportFile" type="file" accept=".json,application/json" hidden /></label><button class="btn danger" data-action="clearRival">Limpar plantel rival</button></div>
 <label class="form-label">País do clube adversário (código TM, facultativo)<input id="rivalCountry" maxlength="12" value="${safe(db.rivalCountry)}" placeholder="pt" /></label>
 <p class="tiny">${db.rivalRoster.length} jogadores rivais importados · ${rival.history.games} jogos com nomes de titulares. A leitura de uma página pública depende do que o TM efetivamente mostra. Não acede a dados ocultos nem à sessão do Edge.</p>
 ${state.rivalCandidate?`<div class="preview-read"><h3>Confirmar plantel capturado</h3><p>Fonte: ${safe(state.rivalCandidate.url||'TM')} · ${state.rivalCandidate.players.length} jogadores. Confirma que estes jogadores pertencem a <b>${safe(op.name||'o clube adversário')}</b> e não ao teu clube.</p><div class="row-buttons"><button class="btn primary" data-action="acceptRival">Confirmar plantel rival</button><button class="btn" data-action="cancelRival">Cancelar</button></div></div>`:''}
 ${rival.probable?`<div class="opponent-result"><small>FORMAÇÃO PROVÁVEL · CONFIANÇA ${safe(rival.confidence)}</small><h2>${safe(rival.probable.formation)}</h2><p>Onze previsto: ${safe(rival.probable.starters.map(s=>s.player.name).join(' · '))}</p><p>Índice médio estimado: ${num(rival.probable.average)}/100. ${rival.theoretical?`Melhor formação teórica do plantel: ${safe(rival.theoretical.formation)} (${num(rival.theoretical.average)}/100).`:''}</p></div>
 <h3>Possíveis fragilidades</h3>${rival.weaknesses.length?rival.weaknesses.map(w=>`<div class="market-skill"><span><b>${safe(w.label)}</b><small>${safe(w.evidence)}</small></span></div>`).join(''):'<p>Sem diferenças suficientemente evidentes entre setores para destacar fraquezas.</p>'}
 ${strengths.length?`<h3>Comparação com o nosso onze</h3>${strengths.map(x=>`<p>• ${safe(x.line)}: ${safe(x.reason)} (diferença indicativa ${x.delta>0?'+':''}${num(x.delta)} pontos).</p>`).join('')}`:''}`:
 `<p><b>Ainda não é possível prever os nomes com atributos reais.</b> Importa pelo menos 11 jogadores adversários com posições e atributos, ou regista os titulares dos últimos jogos para obter uma lista de frequência.</p>`}
 ${rival.history.players.length?`<h3>Jogadores mais utilizados na amostra</h3><div class="market-list">${rival.history.players.slice(0,15).map(x=>`<div class="market-skill"><span><b>${safe(x.name)}</b></span><span>${x.count}/${rival.history.games} jogos</span></div>`).join('')}</div>`:''}
 ${rivalPlan.length?`<h3>Propostas para o nosso jogo</h3><div class="opponent-plan">${rivalPlan.map((plan,i)=>`<div><b>${i+1}. ${safe(plan.title)}</b><p>${safe(plan.text)}</p><small>${safe(plan.evidence)}</small></div>`).join('')}</div>`:''}
 ${rival.notes.length?`<div class="opponent-notes">${rival.notes.map(note=>`<p>• ${safe(note)}</p>`).join('')}</div>`:''}
 <p class="tiny">Se o país do rival ou a nacionalidade dos jogadores forem desconhecidos, a regra dos estrangeiros é apenas provisória. O onze e os pontos fracos são estimativas, nunca informação confirmada sobre as escolhas futuras do treinador. Todas as alterações são propostas e não são enviadas ao TM.</p></section>
 ${op.previewEvidence?.indicators?.length?`<section class="panel"><h2>Elementos do Preview importado</h2><p class="muted">Informações textuais capturadas da antevisão. Não significam necessariamente que o adversário usará essa tática.</p><div class="opponent-notes">${op.previewEvidence.indicators.map(x=>`<p>• ${safe(x)}</p>`).join('')}</div><p class="tiny">Confirma a que equipa pertencem estas informações. A decisão tática depende de outros dados observados.</p></section>`:''}
 <section class="panel"><h2>Relatório pré-jogo</h2>
 ${t.n?`<div class="opponent-summary"><div><small>Golos marcados</small><strong>${t.gf}</strong></div><div><small>Golos sofridos</small><strong>${t.ga}</strong></div><div><small>Ataques pelas alas</small><strong>${t.wingGames} / ${t.n}</strong></div></div>
 <div class="opponent-tendencies"><div><small>Formação frequente</small><strong>${safe(t.formations[0]?.name||'Não informada')}</strong></div><div><small>Estilo frequente</small><strong>${safe(t.styles[0]?.name||'Não informado')}</strong></div><div><small>Direção habitual</small><strong>${safe(t.directions[0]?.name||'Não informada')}</strong></div><div><small>Mentalidade habitual</small><strong>${safe(t.mentalities[0]?.name||'Não informada')}</strong></div></div>
 ${recommend?`<div class="opponent-result"><small>${scout.change?'MUDANÇA SUGERIDA':'PLANO A · MANTER COMO REFERÊNCIA'}</small><h2>${safe(recommend.formation.name)}</h2><p>${scout.change?`Em comparação com o teu 3-2-3-1-1, a alternativa apresenta vantagem heurística de ${num(scout.gain)} pontos para o adversário observado.`:'Não existem dados suficientes ou vantagem clara para justificar trocar o teu 3-2-3-1-1. Mantém o esquema habitual como referência.'}</p>
 <div class="row-buttons"><button class="btn primary" data-action="viewOpponentLineup" data-name="${safe(recommend.formation.name)}">Ver onze proposto</button><button class="btn" data-tab="taticas">Editar táticas</button></div></div>
 <div class="opponent-plan"><div><b>Plano A</b><p>${scout.change?'Considerar a formação alternativa indicada para melhorar a cobertura.':'Começar com o teu esquema habitual e acompanhar os primeiros minutos.'} ${scout.style?`Estilo compatível com o nosso plantel: ${safe(scout.style.name)}.`:''}</p></div><div><b>Plano B</b><p>${strongest&&strongest.formation.name!==recommend.formation.name?`Alternativa: ${safe(strongest.formation.name)}. `:''}Se estiveres a perder, reavalia a capacidade ofensiva antes de trocar jogadores; se estiveres a ganhar, protege as zonas mais pressionadas.</p></div></div>`:''}
 <h3>Observações e limites da análise</h3><div class="opponent-notes">${scout.notes.map(x=>`<p>• ${safe(x)}</p>`).join('')}</div>${dangerous?`<p><b>Nota do treinador:</b> ${safe(dangerous)}</p>`:''}
 <p class="tiny">As variações indicativas (máximo ±4 pontos) são ajustamentos próprios e NÃO representam probabilidades de vitória nem estatísticas oficiais TM. O limite de ${db.maxForeigners} estrangeiros é respeitado pela escolha de onze existente.</p>`:
 `<p><b>Proposta inicial:</b> mantém o 3-2-3-1-1 como referência, com o melhor onze disponível e o limite de cinco estrangeiros. O Preview confirma o próximo adversário, mas não demonstra por si só como jogou nos últimos encontros. Para recomendar mudar de sistema, regista ou importa os jogos anteriores.</p>`}
 </section>
 <section class="panel"><h2>Adicionar jogo observado</h2><form id="opponentGameForm"><div class="form-grid">
 <label>Data<input name="date" type="date" /></label><label>Formação do adversário<input name="formation" placeholder="4-3-3" maxlength="25" /></label>
 <label>Estilo de jogo<select name="style">${optionsHtml(OPPONENT_STYLES,'Desconhecido')}</select></label>
 <label>Mentalidade<select name="mentality">${optionsHtml(OPPONENT_MENTALITIES,'Desconhecida')}</select></label>
 <label>Direção do ataque<select name="direction">${optionsHtml(ATTACK_DIRECTIONS,'Desconhecida')}</select></label>
 <label>Jogou<select name="venue">${optionsHtml(['desconhecido','casa','fora'],'desconhecido')}</select></label>
 <label>Golos marcados<input type="number" name="gf" min="0" max="50" value="0" required /></label>
 <label>Golos sofridos<input type="number" name="ga" min="0" max="50" value="0" required /></label></div>
 <label class="form-label">Titulares observados (um nome por linha, facultativo)<textarea name="starters" rows="3" placeholder="Copia os 11 nomes do onze utilizado nesse jogo"></textarea></label>
 <label class="form-label">Notas do jogo<input name="notes" maxlength="300" placeholder="Jogador-chave, oportunidades, pontos fracos…" /></label>
 <button class="btn primary full" type="submit" ${t.n>=15?'disabled':''}>＋ Guardar jogo e atualizar relatório</button></form>
 <div class="row-buttons"><label class="btn upload">⇩ Importar adversário JSON<input type="file" accept=".json,application/json" id="opponentImportFile" hidden /></label><button class="btn" data-action="exportOpponent">Exportar relatório JSON</button><button class="btn danger" data-action="clearOpponent">Limpar observações</button></div>
 <h3>Jogos registados</h3><div class="opponent-games">${t.n?op.matches.map((g,i)=>`<div class="opponent-game"><div><strong>${safe(g.date||`Jogo ${i+1}`)} · ${safe(g.formation||'Formação ?')}</strong><small>${safe(g.style)} · ${safe(g.direction)} · ${safe(g.mentality)} · ${g.gf}-${g.ga}${g.starters?.length?` · ${g.starters.length} titulares identificados`:``}</small></div><button class="btn danger" data-action="removeOpponentGame" data-id="${safe(g.id)}">Apagar</button></div>`).join(''):'<p class="muted">Ainda não há jogos registados.</p>'}</div>
 </section>`;
}
function bindOpponentFile(){const rivalFile=$('rivalImportFile');if(rivalFile)rivalFile.addEventListener('change',async event=>{
 const file=event.target.files?.[0];if(!file)return;
 try{if(file.size>1000000)throw new Error('Máximo 1 MB para o plantel rival.');
  const data=JSON.parse(await file.text());const players=normalizeRoster(data.players||data.players_ar||data.roster||data);
  if(!db.opponent.name)throw new Error('Confirma primeiro o nome do adversário.');
  state.rivalCandidate={players,url:'ficheiro local'};render();notify('Plantel rival lido. Confirma a equipa antes de guardar.');
 }catch(err){notify('Erro no plantel rival: '+err.message,true);}finally{event.target.value='';}
 });const element=$('opponentImportFile');if(!element)return;element.addEventListener('change',async event=>{
 const file=event.target.files?.[0];if(!file)return;
 try{if(file.size>200000)throw new Error('Ficheiro demasiado grande (200 KB).');
 const data=JSON.parse(await file.text());const imported=normalizeOpponent(data.opponent||data);const sameClub=imported.name&&db.opponent.name&&imported.name.toLocaleLowerCase('pt-PT')===db.opponent.name.toLocaleLowerCase('pt-PT');db.opponent=imported;db.rivalTeam='';db.rivalRoster=Array.isArray(data.rivalRoster)&&data.rivalRoster.length?normalizeRoster(data.rivalRoster):(sameClub?db.rivalRoster:[]);db.rivalCountry=String(data.rivalCountry||(sameClub?db.rivalCountry:'')).trim().toLowerCase().slice(0,12);
 persist();render();notify('Adversário importado e relatório atualizado.');
 }catch(error){notify(`Erro a importar adversário: ${error.message}`,true);}finally{event.target.value='';}
});}
function renderSettings(){return `<section class="panel"><h1>Opções e transparência</h1><h2>Regra de estrangeiros</h2><p>Máximo de estrangeiros nos 16 convocados (11 titulares + até 5 suplentes). Guia histórico do TM; confirma a regra da tua competição.</p><label class="form-label">País do clube (código TM: pt, br, es, ...)<input id="clubCountry" class="select" value="${safe(db.clubCountry||'')}" placeholder="pt" maxlength="12" /></label><label class="form-label">Máximo de estrangeiros<select id="foreignLimit" class="select">${[0,1,2,3,4,5,6,7,8,9,10,11].map(n=>`<option value="${n}" ${db.maxForeigners===n?'selected':''}>${n}</option>`).join('')}</select></label><p class="tiny">A nacionalidade é comparada com a do clube; também podes assinalar Nacional/Estrangeiro no editor do jogador. Estes dados nunca são enviados ao TM.</p><h2>Plantel e backups</h2><div class="option-row"><div><b>Backup completo</b><small>Guarda plantel, táticas, adversário e histórico de estrelas antes de reinstalar.</small></div><button class="btn primary" data-action="backupFull">Exportar tudo</button></div><label class="btn upload full">⇩ Restaurar backup completo<input type="file" id="fullBackupFile" accept=".json,application/json" hidden /></label><div class="option-row"><div><b>Plantel atual</b><small>${db.players.length} jogadores · ${db.demo?'demonstração':'dados importados'}</small></div><button class="btn" data-action="export">Exportar</button></div><div class="option-row"><div><b>Exemplo de demonstração</b><small>Substitui temporariamente o plantel pelos jogadores fictícios</small></div><button class="btn" data-action="demo">Usar</button></div><div class="option-row"><div><b>Eliminar dados locais</b><small>Apaga a importação e regressa à demonstração</small></div><button class="btn danger" data-action="clear">Limpar</button></div></section>
 <section class="panel"><h2>Como são escolhidos os jogadores?</h2><p>O motor soma os atributos mais importantes para cada posição (escala normalizada 0–100), e ajusta a adequação posicional, rotina e condição quando disponível. Testa formações de origem e personalizadas com um algoritmo de atribuição global, sem repetir jogadores.</p><p class="warning">Os pesos e os índices são <b>heurísticos e não oficiais</b>. Não equivalem aos valores internos do TM nem às pontuações R5/R6/REC. Sem informações do adversário, nenhuma tática pode ser garantida como superior num jogo concreto.</p><p>O navegador TM integrado é exclusivo da APK, e o acesso à sessão não é partilhado com o Edge. A importação exige ação explícita tua.</p></section>
 <section class="panel"><h2>Créditos / fontes</h2><p>Projeto independente RJP TM Tactics. Inspiração funcional em ferramentas públicas da comunidade e na organização de atributos do Trophy Manager.</p><p><a href="https://greasyfork.org/en/scripts/515818-tm-compare-players-r6" target="_blank" rel="noopener noreferrer">TM Compare Players R6</a> · <a href="https://greasyfork.org/en/scripts/591412-trophy-manager-player-position-analysis-ranking" target="_blank" rel="noopener noreferrer">Position Analysis & Ranking</a></p><p class="tiny">Sem relação oficial com o Trophy Manager ou com o Tactics Pro de Saber Nasr. Não incorporamos o código nem o serviço de licenças deste último.</p></section>`;}
function findPlayer(id){return db.players.find(p=>p.id===id);}
function renderDetails(){
 const p=findPlayer(state.detail);if(!p)return '';
 const keys=parsePositions(p.fp).includes('GK')?GK_SKILLS:OUT_SKILLS;
 const scored=playerPositionProfile(p,{limit:5});
 const rec=suggestPositions(p), changes=rec.suggestions;
 return `<div class="modal-overlay" data-action="closeModal"><div class="modal" role="dialog" aria-modal="true" aria-label="Detalhes do jogador"><div class="section-head"><h2>${safe(p.name)}</h2><button class="close" data-action="closeModal" aria-label="Fechar">×</button></div><p>${safe(p.fp)} · ${p.age||'?'} anos · ${foreignStatus(p,db.clubCountry)===true?'🌍 Estrangeiro':foreignStatus(p,db.clubCountry)===false?'Nacional':'⚠ Nacionalidade por confirmar'} · rotina ${p.routine} · condição ${p.condition==null?'não indicada':p.condition+'%'}</p>${unavailableReason(p)==='lesionado'?'<p class="warning">Lesionado: indisponível para recomendações enquanto durar a lesão.</p>':''}<h3>Melhores posições estimadas</h3><div class="rating-bars">${scored.map(r=>`<div><b>${r.pos}</b><div class="progress"><i style="width:${r.adjusted??0}%"></i></div>${r.adjusted==null?'—':badge(r.adjusted)}</div>`).join('')}</div>
 <h3>Perfil técnico e adaptação</h3><div class='role-insights'>${scored.map(r=>`<div class='role-row'><strong>${safe(r.pos)}${r.natural?' ★':''}</strong><span>Base ${num(r.technical)} · adaptação ${Math.round(r.fit*100)}%</span><b>${r.adjusted==null?'Indisponível':num(r.adjusted)+'/100'}</b></div>`).join('')}</div><p class='tiny'>Base: atributos técnicos por posição. Adaptação: penalização estimada por jogar fora da posição natural. Índice final: inclui rotina e condição; não é uma avaliação oficial do TM.</p><h3>Alteração de posição sugerida</h3>${changes.length?`<div class="suggestion-list">${changes.map(c=>`<button class="suggestion-row" data-action="compareFromDetail" data-pos="${safe(c.pos)}" data-playerid="${safe(p.id)}"><div><b>${safe(rec.current.pos)} → ${safe(c.pos)} (${safe(POSITION_NAMES[c.pos])})</b><small>${safe(c.reason)}</small></div><span class="change-pill ${c.type==='mudanca'?'improve':'fallback'}">${c.gain>0?'+':''}${num(c.gain)}</span></button>`).join('')}</div>`:'<p class="muted">Os índices atuais não indicam uma mudança vantajosa ou uma alternativa de eficácia próxima para este jogador.</p>'}
 <p class="tiny">A mudança é uma sugestão de utilização no onze, não uma alteração automática na conta TM.</p>
 <button class="btn primary" data-action="trainFromDetail" data-playerid="${safe(p.id)}">Plano de treino deste jogador →</button><h3>Atributos</h3><div class="skills-grid">${keys.map(k=>`<div><span>${safe(LABELS[k])}</span><b>${p[k]??'—'}</b></div>`).join('')}</div><div class="row-buttons"><button class="btn primary" data-action="edit">Editar</button><button class="btn" data-action="compareFromDetail" data-pos="${safe(scored[0]?.pos||'DC')}" data-playerid="${safe(p.id)}">Comparar nesta posição</button><button class="btn danger" data-action="delete">Apagar</button></div></div></div>`;
}
function renderEdit(){const p=state.edit==='new'?{id:'',name:'',fp:'M C',age:22,routine:0,condition:100,inj:'',ban:''}:findPlayer(state.edit);if(!p)return '';
 const keys=[...new Set([...OUT_SKILLS,...GK_SKILLS])];
 return `<div class="modal-overlay" data-action="closeEdit"><form class="modal" id="playerForm"><div class="section-head"><h2>${state.edit==='new'?'Adicionar jogador':'Editar jogador'}</h2><button type="button" class="close" data-action="closeEdit">×</button></div><div class="form-grid"><label>Nome<input name="name" value="${safe(p.name)}" maxlength="80" required /></label><label>Posição (ex.: M C, D LR)<input name="fp" value="${safe(p.fp)}" required /></label><label>Idade<input type="number" name="age" min="16" max="50" value="${p.age}" /></label><label>País do jogador (código, ex.: pt, br)<input name="country" value="${safe(p.country||'')}" maxlength="12" placeholder="pt" /></label><label>Classificação<select name="foreign"><option value="" ${p.foreign==null?'selected':''}>Automática pelo país</option><option value="false" ${p.foreign===false?'selected':''}>Nacional</option><option value="true" ${p.foreign===true?'selected':''}>Estrangeiro</option></select></label><label>Rotina<input type="number" name="routine" min="0" max="200" value="${p.routine}" /></label><label>REC (0–10)<input type="number" name="rec" min="0" max="10" step="0.01" value="${p.rec??0}" /></label><label>ASI<input type="number" name="asi" min="0" max="10000000" value="${p.asi??0}" /></label><label>Condição %<input type="number" name="condition" min="0" max="100" value="${p.condition??100}" /></label><label>Indisponibilidade<select name="inj"><option value="" ${unavailableReason(p)!=='lesionado'?'selected':''}>Disponível</option><option value="1" ${unavailableReason(p)==='lesionado'?'selected':''}>Lesionado / indisponível</option></select></label></div><h3>Atributos (0–20)</h3><div class="skill-input-grid">${keys.map(k=>`<label>${safe(LABELS[k])}<input name="${k}" type="number" min="0" max="20" value="${p[k]??0}" /></label>`).join('')}</div><button type="submit" class="btn primary full">Guardar jogador</button></form></div>`;
}
function bindInputFile(){
 const backup=$('fullBackupFile');if(backup)backup.addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   if(file.size>3000000)throw new Error('Backup demasiado grande (máximo 3 MB).');
   const parsed=JSON.parse(await file.text());
   if(parsed?.schema!=='rjp-tm-full-backup-v1'||!parsed.data||!Array.isArray(parsed.data.players))throw new Error('Não é um backup completo da RJP TM Tactics.');
   const d=parsed.data;const players=normalizeRoster(d.players);
   if(!confirm(`Restaurar ${players.length} jogadores e o histórico? Substituirá os dados atuais desta instalação.`))return;
   db={...d,players,formations:Array.isArray(d.formations)?d.formations.map(x=>{try{return validateCustomFormation(x);}catch{return null;}}).filter(Boolean).slice(0,30):[],
    progressHistory:sanitizeHistory(d.progressHistory,new Set(players.map(p=>p.id))),investments:sanitizeInvestmentList(d.investments),matchHistory:sanitizeOwnMatches(d.matchHistory),matchPlans:sanitizeMatchPlans(d.matchPlans),demo:!!d.demo,maxForeigners:Number.isInteger(d.maxForeigners)&&d.maxForeigners>=0&&d.maxForeigners<=11?d.maxForeigners:5};
   if(!db.opponent||!Array.isArray(db.opponent.matches))db.opponent=emptyOpponent();
   if(!Array.isArray(db.rivalRoster))db.rivalRoster=[];
   state.tab='analise';state.formation='auto';state.devPlayer='';state.detail=null;state.edit=null;persist();render();notify('Backup completo restaurado.');
  }catch(error){notify('Erro no backup: '+error.message,true);}finally{e.target.value='';}
 });
 const tf=$('tacticsImportFile');if(tf)tf.addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;
  try{const parsed=JSON.parse(await file.text());if(!Array.isArray(parsed.formations))throw new Error('O ficheiro não contém formations.');
   const incoming=parsed.formations.map(validateCustomFormation);let added=0;
   for(const f of incoming){if(db.formations.length>=30)break;
    if(Object.keys(combinedFormations(db.formations)).some(n=>n.toLocaleLowerCase('pt-PT')===f.name.toLocaleLowerCase('pt-PT')))continue;
    db.formations.push(f);added++;
   }
   persist();render();notify(`${added} táticas importadas.`);
  }catch(err){notify(`Falha a importar táticas: ${err.message}`,true);}finally{e.target.value='';}
 });
 const file=$('importFile');if(!file)return;file.addEventListener('change',async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try{const r=importText(await f.text(),f.name);acceptImport(r);}
 catch(err){notify(err.message,true);}finally{e.target.value='';}
});}
function acceptImport(players,club='',clubCountry=''){const previous=new Map(db.players.map(p=>[String(p.id),p]));players=players.map(p=>{const old=previous.get(String(p.id));return old?{...p,foreign:p.foreign??old.foreign,country:p.country||old.country||''}:p;});const date=new Date().toISOString().slice(0,10);let history=db.progressHistory;for(const p of players)history=mergeSnapshot(history,playerSnapshot(p,date));db={...db,players,progressHistory:history,demo:false,clubCountry:String(clubCountry||db.clubCountry||'').toLowerCase(),updated:new Date().toISOString(),club:club||db.club||''};state.tab='analise';state.formation='auto';state.detail=null;state.compareA=null;state.compareB=null;persist();render();notify('✓ '+players.length+' jogadores importados. Histórico de treino guardado.');}
let nativeImportBusy=false;
async function consumeNativeImport(){
 if(!isNative||nativeImportBusy)return;
 nativeImportBusy=true;
 try{
  try{
   const r=await TMBridge.consumeImport();
   if(r?.json){
    const payload=JSON.parse(r.json);
    acceptImport(normalizeRoster(payload.players||payload),payload.club||'',payload.clubCountry||'');
   }
  }catch(e){notify('Não foi possível importar o plantel: '+e.message,true);}
  try{
   const result=await TMBridge.consumeRival();
   if(result?.json){
    const data=JSON.parse(result.json),players=normalizeRoster(data.players);
    state.rivalCandidate={players,url:data.url||''};state.tab='adversario';render();
    notify('Jogadores encontrados. Confirma o clube antes de guardar.');
   }
  }catch(e){notify('Falha na leitura do plantel rival: '+e.message,true);}
  let payload=null,pending=null;
  try{
   const result=await TMBridge.consumePreview();
   if(!result?.json)return;
   pending=pendingTMIntent(localStorage.getItem(TM_CAPTURE_KEY));
   localStorage.removeItem(TM_CAPTURE_KEY);
   payload=JSON.parse(result.json);
   if(pending)pending.club=db.club;
   const request=localStorage.getItem(RIVAL_REQUEST);
   localStorage.removeItem(RIVAL_REQUEST);
   const route=routeTMCapture(payload,pending||{});
   const source=importedSourceSummary(payload);
   if(route==='market'){
    state.importNotice=null;
    if(request&&!pending){
     const req=JSON.parse(request);
     state.tab='adversario';render();
     if(!validRequest(req,linkedPreview(db.opponent)))throw Error('Pedido expirado ou jogo diferente. Volta a pedir o perfil.');
     reviewRival(req.key,payload);return;
    }
    state.marketDraft=parseMarketProfile(payload);state.investmentEdit='new';
    state.tab='investir';render();
    notify('Perfil recebido. Confirma posição, atributos e preços antes de guardar.');
   }else if(route==='lineup'){
    const match=db.matchHistory.find(m=>m.id===pending.matchId);
    if(!match||!db.matchPlans.some(p=>p.id===match.planId))throw Error('O jogo ou plano já não está disponível.');
    const evidence=matchPageLineupCandidates(payload,db.players);
    state.importNotice=null;state.actualElevenMatch=match.id;
    state.actualElevenSuggestion={...evidence,matchId:match.id};state.tab='resultados';render();
    notify(evidence.suggested.length===11?'11 candidatos identificados. Confirma cada titular e exclui suplentes antes de guardar.':'Página analisada ('+(evidence.source==='dom'?'IDs DOM':'texto')+'). Confirma o onze real manualmente.');
   }else if(route==='post'){
    const parsed=parseMatchReportCapture(payload,db.club);
    const audit=inspectTMExtraction('post',parsed);
    state.reportDraft=parsed;
    state.importNotice={kind:audit.complete?'ready':'partial',type:'post',message:audit.message,missing:audit.missing,source};
    state.importNotice.captureText=String(payload.text||'').slice(0,30000);
    state.tab='importar';state.importStage='post';render();
    notify('Relatório recebido. '+(audit.complete?'Revê os dados antes de guardar.':'Existem campos por confirmar.'),!audit.complete);
   }else if(route==='preview'){
    const parsed=parsePreviewCapture(payload,db.club);
    const audit=inspectTMExtraction('preview',parsed);
    db.preview=parsed;
    state.importNotice={kind:audit.complete?'ready':'partial',type:'preview',message:audit.message,missing:audit.missing,source,captureText:[payload.title,payload.text].filter(Boolean).join('\n')};
    state.tab='importar';state.importStage='preview';persist();render();
    notify(audit.complete?'Pré-jogo importado. Confirma os dados para guardar.':'Página do TM importada parcialmente: completa os campos em falta.',!audit.complete);
   }
  }catch(e){
   const type=pending?.type||(['post','preview'].includes(state.importStage)?state.importStage:'preview');
   if(payload?.kind==='marketPlayer'||pending?.matchId){
    notify('Falha na leitura do TM: '+e.message,true);
   }else{
    const reviewText=type==='preview'&&['varios-jogos','antevisao-nao-identificada','marcador-detetado'].includes(e.code)?String(payload?.text||'').slice(0,25000):'';
    state.importNotice={kind:'failed',type,reason:e.code,reviewText,captureText:reviewText?[payload.title,payload.text].filter(Boolean).join('\n'):'',message:(String(e.message||'Erro na captura.').slice(0,260)+(type==='post'&&!state.nativeFocusedImport?' Na APK antiga, podes copiar o relatório e usar «Colar texto copiado e analisar» em Pós-jogo.':'')),source:importedSourceSummary(payload)};
    state.tab='importar';state.importStage=type;render();
    notify('Importação TM não concluída. Consulta o diagnóstico no separador Importar TM.',true);
   }
  }
 }finally{nativeImportBusy=false;}
}
/** Uma importação pedida pelo utilizador, com tipo registado antes de abrir o TM.
 * Nas APK antigas, «home» conserva os botões ⇩ Preview/⇩ Jogo existentes.
 */
function beginTMMatchImport(type){
 if(!isNative){
  state.tab='importar';state.importStage=type==='post'?'post':'preview';render();
  notify('Na WebApp, o TM não permite acesso à sessão privada. Copia o texto e utiliza a alternativa de importação.',true);
  return;
 }
 if(!['preview','post'].includes(type))return;
 if(type==='post'&&!state.nativeFocusedImport&&!window.confirm(
  'A tua APK tem o navegador antigo. Para tentar importar o Pós-jogo:\n\n1. Abre o jogo concluído e o relatório final.\n2. Toca em «⇩ Jogo» ou, na versão da tua imagem, «⇩ Ler antevisão».\n3. Confirma a captura e regressa à RJP.\n\nSe falhar, regressa a Importar TM → Pós-jogo e usa «Colar texto copiado e analisar». Abrir o TM?'
 ))return;
 try{localStorage.setItem(TM_CAPTURE_KEY,JSON.stringify({type,createdAt:Date.now()}));}
 catch{notify('Não foi possível iniciar a captura TM.',true);return;}
 state.importNotice={type,kind:'awaiting',message:type==='post'&&!state.nativeFocusedImport?
  'APK antiga: abre o relatório completo e utiliza «⇩ Jogo» ou «⇩ Ler antevisão». Se falhar, cola o texto no separador Pós-jogo.':
  'Abre a página correspondente no TM e toca no botão de captura; a RJP recolherá o texto visível.',source:null};
 state.tab='importar';state.importStage=type==='preview'?'preview':'post';render();
 openTM(state.nativeFocusedImport?(type==='preview'?'preview':'report'):'home');
}
async function openTM(page='players',rivalKey=''){
 localStorage.removeItem(RIVAL_REQUEST);
 if(isNative&&rivalKey)localStorage.setItem(RIVAL_REQUEST,JSON.stringify({key:rivalKey,time:Date.now(),scope:scopeOf(linkedPreview(db.opponent))}));
 if(!isNative){window.open(page==='market'?'https://trophymanager.com/transfer/':['home','preview','report'].includes(page)?'https://trophymanager.com/home/':'https://trophymanager.com/players/','_blank','noopener,noreferrer');return;}
 try{await TMBridge.openBrowser({page});}catch(e){localStorage.removeItem(RIVAL_REQUEST);notify('Navegador não disponível nesta compilação. '+e.message,true);}}
function onClick(e){const el=e.target.closest('[data-action],[data-tab],[data-form],[data-player]');if(!el)return;
 const action=el.dataset.action;
 if(action==='directorReset'){state.saleIds=[];render();return;}
 if(action==='directorToggle'){
  const player=db.players.find(p=>String(p.id)===String(el.dataset.id));
  if(!player)return;
  const ids=new Set(state.saleIds||[]);
  if(ids.has(String(player.id)))ids.delete(String(player.id));
  else ids.add(String(player.id));
  state.saleIds=[...ids];
  render();return;
 }
 if(action==='copyPreviewText'){
  const n=state.importNotice;
  const text=n?.captureText||n?.reviewText;
  if(!text||!confirm('O texto pode incluir dados da conta. Revê-o antes de partilhar. Copiar para a área de transferência?'))return;
  try{navigator.clipboard.writeText(text).then(()=>notify('Texto copiado.')).catch(()=>window.prompt('Copia o texto da captura:',text));}
  catch{window.prompt('Copia o texto da captura:',text);}
  return;
 }
 if(action==='copyImportDiagnostic'){
  try{
   const json=JSON.stringify(createTMShareableDiagnostic(state.importNotice,{version:APP_VERSION,focusedImport:state.nativeFocusedImport}),null,2);
   if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(json)
     .then(()=>notify('Diagnóstico técnico copiado. Podes partilhá-lo para analisarmos a falha.'))
     .catch(()=>window.prompt('Copia este diagnóstico sem informação privada:',json));
   }else window.prompt('Copia este diagnóstico sem informação privada:',json);
  }catch(e){notify('Não foi possível gerar um diagnóstico: '+e.message,true);}
  return;
 }
 if(action==='retryImportTM'){beginTMMatchImport(el.dataset.stage);return;}
 if(action==='cancelImportTM'){
  localStorage.removeItem(TM_CAPTURE_KEY);
  state.importNotice=null;render();notify('Pedido de importação cancelado.');return;
 }
 if(action==='dismissImportNotice'){state.importNotice=null;render();return;}
 if(action==='compareLowForm'){
  const player=db.players.find(p=>String(p.id)===el.dataset.playerid);
  const candidate=db.players.find(p=>String(p.id)===el.dataset.candidateid);
  if(!player||!candidate)return;
  state.tab='comparar';state.compareA=String(player.id);state.compareB=String(candidate.id);
  state.position=el.dataset.position;render();window.scrollTo(0,0);return;
 }
 if(action==='importStage'){
  const stage=el.dataset.stage;
  if(!['preview','post','plantel'].includes(stage))return;
  state.tab='importar';state.importStage=stage;render();window.scrollTo(0,0);return;
 }
 if(action==='openImportPreview'||action==='openImportPost'){
  state.tab='importar';state.importStage=action==='openImportPreview'?'preview':'post';
  render();window.scrollTo(0,0);return;
 }
 if(action==='deletePlayerRating'){
  const match=db.matchHistory.find(m=>m.id===el.dataset.id);
  if(!match?.playerRatings?.some(p=>p.playerId===el.dataset.playerid))return;
  if(!confirm('Eliminar a nota deste jogador neste jogo?'))return;
  match.playerRatings=sanitizePlayerMatchRatings(match.playerRatings.filter(p=>p.playerId!==el.dataset.playerid));
  persist();render();notify('Nota removida do histórico.');return;
 }
 if(action==='closeActualEleven'){
  state.actualElevenSuggestion=null;
  if(e.target.closest('.actual-eleven-modal')&&!e.target.classList.contains('close')&&e.target.dataset.action!=='closeActualEleven')return;
  state.actualElevenMatch=null;render();return;
 }
 if(action==='editActualEleven'){
  state.actualElevenSuggestion=null;
  const match=db.matchHistory.find(m=>m.id===el.dataset.id);
  if(!match||!db.matchPlans.some(p=>p.id===match.planId)){notify('Associa primeiro um plano pré-jogo ao resultado.',true);return;}
  state.actualElevenMatch=match.id;render();return;
 }
 if(action==='pasteClipboardPost'){
  const field=$('matchReportPaste');
  if(!field)return;
  if(!navigator.clipboard?.readText){
   field.focus();
   notify('Leitura direta da área de transferência indisponível nesta APK. Mantém premido no campo e escolhe Colar.',true);
   return;
  }
  navigator.clipboard.readText().then(raw=>{
   if(!raw?.trim())throw Error('A área de transferência está vazia.');
   if(raw.length>30000)throw Error('Texto maior que 30 000 carateres. Copia apenas o relatório final do jogo.');
   field.value=raw;
   const parsed=parsePastedMatchReport(raw,db.club);
   const audit=inspectTMExtraction('post',parsed);
   state.reportDraft=parsed;
   state.importNotice={kind:'partial',type:'post',message:'Texto recebido da área de transferência. Origem não verificada: confirma todos os campos. '+audit.message,missing:audit.missing,source:null};
   state.tab='importar';state.importStage='post';render();
   notify('Texto analisado. Revê e confirma o relatório antes de guardar.');
  }).catch(error=>{
   field.focus();
   notify('Não foi possível importar da área de transferência: '+error.message+' Usa o campo de texto e escolhe Colar.',true);
  });
  return;
 }
 if(action==='parsePastedMatchReport'){
  try{
   const parsed=parsePastedMatchReport($('matchReportPaste')?.value||'',db.club);
   const audit=inspectTMExtraction('post',parsed);
   state.reportDraft=parsed;
   state.importNotice={kind:'partial',type:'post',message:'Texto inserido manualmente. Origem não verificada: confirma todos os campos. '+audit.message,missing:audit.missing,source:null};
   state.tab='importar';state.importStage='post';render();notify('Texto analisado. Confirma o resultado e a formação antes de guardar.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(action==='discardMatchReport'){state.reportDraft=null;state.importNotice=null;render();notify('Captura descartada. Nenhum resultado foi guardado.');return;}
 if(action==='importTMPreview'||action==='openTMCalendar'||action==='openTMUpcoming'){
  beginTMMatchImport('preview');return;
 }
 if(action==='importTMPost'||action==='openTMReport'){
  beginTMMatchImport('post');return;
 }
 if(action==='importActualElevenTM'){
  const match=db.matchHistory.find(m=>m.id===state.actualElevenMatch);
  if(!match?.planId){notify('Guarda e associa primeiro o plano pré-jogo.',true);return;}
  if(!isNative){notify('A captura direta do TM exige a APK. Na WebApp usa o registo manual.',true);return;}
  try{localStorage.setItem(TM_CAPTURE_KEY,JSON.stringify({matchId:match.id,createdAt:Date.now()}));}
  catch{notify('Não foi possível preparar a captura.',true);return;}
  if(!confirm('No TM, abre o jogo já realizado. Na nova APK toca em «⇩ Jogo». Na versão antiga, usa «⇩ Ler antevisão» (apenas texto). Confirma os onze na RJP antes de guardar. Continuar?'))return;
  state.actualElevenMatch=null;state.actualElevenSuggestion=null;
  render();openTM('home');return;
 }
 if(action==='fillActualEleven'){
  const match=db.matchHistory.find(m=>m.id===state.actualElevenMatch);
  const plan=db.matchPlans.find(p=>p.id===match?.planId);
  if(!plan)return;
  if(!confirm('Usar os 11 recomendados como ponto de partida? Confirma e corrige os titulares reais antes de guardar.'))return;
  const fields=[...document.querySelectorAll('#actualElevenForm select[name="actualPlayer"]')];
  fields.forEach((select,i)=>{select.value=String(plan.starters[i]?.id||'');});
  notify('Preenchido. Confirma os onze efetivamente utilizados antes de guardar.');return;
 }
 if(action==='closeModal'){if(e.target.closest('.modal')&&!e.target.classList.contains('close'))return;state.detail=null;render();return;}
 if(action==='closeEdit'){if(e.target.closest('form')&& !e.target.classList.contains('close'))return;state.edit=null;render();return;}
 if(el.dataset.tab){state.tab=el.dataset.tab;state.detail=null;state.edit=null;render();window.scrollTo(0,0);return;}
 if(el.dataset.form){state.formation=el.dataset.form;state.tab='analise';render();return;}
 if(el.dataset.player){state.detail=el.dataset.player;render();return;}
 if(action==='deleteMatchPlan'){
  const id=el.dataset.id;
  if(db.matchHistory.some(m=>m.planId===id)){notify('O plano já está associado a um resultado. Mantém-no para preservar o histórico.',true);return;}
  if(!confirm('Eliminar este plano pré-jogo ainda não utilizado?'))return;
  db.matchPlans=db.matchPlans.filter(p=>p.id!==id);persist();render();notify('Plano eliminado.');return;
 }
 if(action==='deleteOwnMatch'){
  if(!confirm('Eliminar este resultado do histórico?'))return;
  db.matchHistory=db.matchHistory.filter(m=>m.id!==el.dataset.id);
  persist();render();notify('Resultado removido.');return;
 }
 if(action==='marketImport'){try{loadMarketDraft($('marketPaste').value);}catch(err){notify(err.message,true);}return;}
 if(action==='investmentNew'){state.marketDraft=null;state.investmentEdit='new';state.tab='investir';render();return;}
 if(action==='investmentCancel'){state.investmentEdit=null;render();return;}
 if(action==='investmentEdit'){state.investmentEdit=el.dataset.id;state.tab='investir';render();return;}
 if(action==='investmentDelete'){
  const id=el.dataset.id;if(!confirm('Remover este candidato da tua lista local?'))return;
  db.investments=db.investments.filter(c=>c.id!==id);if(state.investmentEdit===id)state.investmentEdit=null;
  persist();render();notify('Candidato removido.');return;
 }
 if(action==='newTactic'||action==='copyExample'||action==='copyBuiltIn'){
  const preset=action==='copyBuiltIn'?FORMATIONS[el.dataset.name]:FORMATIONS['3-2-3-1-1'];
  if(!preset)return;
  state.tacticDraft=newDraft({name:action==='copyBuiltIn'?`Minha ${el.dataset.name}`:'Minha 3-2-3-1-1',positions:preset});state.tacticOrigin=null;
  state.tab='taticas';render();return;
 }
 if(action==='cancelTactic'){state.tacticDraft=null;state.tacticOrigin=null;render();return;}
 if(action==='editTactic'){const f=db.formations.find(f=>f.name===el.dataset.name);if(!f)return;
  state.tacticOrigin=f.name;state.tacticDraft=newDraft(f);state.tab='taticas';render();return;}
 if(action==='deleteTactic'){const name=el.dataset.name;if(!confirm(`Apagar a tática "${name}"?`))return;
  db.formations=db.formations.filter(f=>f.name!==name);if(state.formation===name)state.formation='auto';
  if(state.tacticOrigin===name){state.tacticDraft=null;state.tacticOrigin=null;}
  persist();render();notify('Tática apagada.');return;}
 if(action==='useTactic'||action==='useExample'){
  state.formation=action==='useExample'?'3-2-3-1-1':el.dataset.name;state.tab='analise';render();return;
 }
 if(action==='saveTactic'||action==='testDraft'){
  if(!state.tacticDraft)return;state.tacticDraft.name=$('tacticName')?.value||'';
  try{const f=validateCustomFormation(state.tacticDraft),collisions=Object.keys(combinedFormations(db.formations.filter(x=>x.name!==state.tacticOrigin)));
   if(collisions.some(x=>x.toLocaleLowerCase('pt-PT')===f.name.toLocaleLowerCase('pt-PT')))throw new Error('Já existe uma tática com esse nome.');
   if(action==='testDraft'){
    const candidate=analyzeFormation(db.players,f.name,[f],{maxForeigners:db.maxForeigners,clubCountry:db.clubCountry});if(!candidate){notify('São necessários 11 jogadores disponíveis para simular esta tática.',true);return;}
    notify(`Simulação: ${f.name} · índice ${num(candidate.average)}/100. Guarda para a comparar com as outras.`);return;
   }
   if(!state.tacticOrigin&&db.formations.length>=30)throw new Error('Limite de 30 táticas guardadas.');
   db.formations=db.formations.filter(x=>x.name!==state.tacticOrigin);db.formations.push(f);
   state.formation=f.name;state.tacticOrigin=null;state.tacticDraft=null;state.tab='analise';persist();render();notify(`Tática «${f.name}» guardada e selecionada.`);return;
  }catch(err){notify(err.message,true);return;}
 }
 if(action==='exportTactics'){
  const payload={app:'RJP TM Tactics',version:APP_VERSION,formations:db.formations};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='rjp-tm-taticas.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
 if(action==='devTraining'||action==='devMarket'||action==='devStars'){state.devView=action==='devTraining'?'treino':action==='devStars'?'estrelas':'mercado';if(el.dataset.pos)state.devPosition=el.dataset.pos;state.tab='desenvolver';state.detail=null;render();return;}
 if(action==='saveProgress'){
  const player=findPlayer(state.devPlayer);if(!player)return;
  const day=$('progressDate')?.value||new Date().toISOString().slice(0,10);
  if(day>new Date().toISOString().slice(0,10)){notify('A observação não pode ter uma data futura.',true);return;}
  try{db.progressHistory=mergeSnapshot(db.progressHistory,playerSnapshot(player,day));persist();render();notify('Observação guardada; a previsão será recalculada após novo treino.');}
  catch(error){notify(error.message,true);}return;
 }
 if(action==='backupFull'){
  const payload={schema:'rjp-tm-full-backup-v1',version:APP_VERSION,savedAt:new Date().toISOString(),data:db};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='RJP_TM_Tactics_Backup_Completo.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);notify('Backup completo exportado. Guarda-o antes de desinstalares a APP.');return;
 }
 if(action==='viewPlayerDevelopment'){state.detail=el.dataset.playerid;render();return;}
 if(action==='trainFromDetail'){state.devView='treino';state.devPlayer=el.dataset.playerid;state.devRole='auto';state.tab='desenvolver';state.detail=null;render();return;}
 if(action==='viewOpponentLineup'){
  state.formation=el.dataset.name;state.tab='analise';render();return;
 }
 if(action==='removeOpponentGame'){
  db.opponent.matches=db.opponent.matches.filter(g=>g.id!==el.dataset.id);persist();render();return;
 }
 if(action==='clearOpponent'){
  if(!confirm('Eliminar as observações do adversário?'))return;db.opponent=emptyOpponent();db.rivalRoster=[];db.rivalCountry='';persist();render();return;
 }
 if(action==='exportOpponent'){
  const blob=new Blob([JSON.stringify({schema:'rjp-tm-opponent-v2',opponent:db.opponent,rivalRoster:db.rivalRoster,rivalCountry:db.rivalCountry},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='RJP_TM_Adversario.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);return;
 }
 if(action==='openTMMarket'){localStorage.removeItem(TM_CAPTURE_KEY);openTM('market');return;}
 if(action==='openTM'){localStorage.removeItem(TM_CAPTURE_KEY);openTM();return;}
 if(action==='readRivalTM'||action==='pasteRival'){
  const key=el.form.dataset.key;
  localStorage.removeItem(TM_CAPTURE_KEY);
  localStorage.removeItem(RIVAL_REQUEST);
  if(action==='readRivalTM')openTM('home',key);
  else try{reviewRival(key,el.form.querySelector('textarea').value);}catch(err){notify(err.message,true);}
  return;
 }
 if(action==='skipProfile'){updateRivalProfile(el.dataset.key,{later:true});return;}
 if(action==='skipClub'){db.profileSkip=db.opponent.name;persist();render();return;}
 if(action==='openTMRival'){localStorage.removeItem(TM_CAPTURE_KEY);openTM('home');return;}
 if(action==='cancelRival'){state.rivalCandidate=null;render();return;}
 if(action==='bindDuelClub'){
  if(db.opponent.name&&confirm('Confirmas que o plantel guardado pertence a '+db.opponent.name+'? Exemplos: '+db.rivalRoster.slice(0,4).map(p=>p.name).join(', '))){
   db.rivalTeam=db.opponent.name;persist();render();
  }
  return;
 }
 if(action==='acceptRival'){
  if(!db.opponent.name){notify('Confirma primeiro o nome do clube adversário.',true);return;}
  if(!state.rivalCandidate?.players?.length)return;
  if(!confirm(`Confirma que estes ${state.rivalCandidate.players.length} jogadores pertencem ao clube ${db.opponent.name}?`))return;
  delete db.profileSkip;db.rivalTeam=db.opponent.name;db.rivalRoster=state.rivalCandidate.players;state.rivalCandidate=null;persist();render();notify('Plantel rival guardado. Previsão atualizada.');return;
 }
 if(action==='clearRival'){if(!confirm('Apagar jogadores do adversário guardados localmente?'))return;db.rivalRoster=[];persist();render();return;}
 if(action==='parsePreviewText'||action==='reviewTMCapture'){
  try{
   const text=($(action==='reviewTMCapture'?'tmReviewText':'previewPaste')?.value||'').trim();
   if(!text)throw Error('Indica o texto da antevisão.');
   const payload={title:'Texto revisto manualmente',text};
   const parsed=parsePreviewCapture(payload,db.club);
   const audit=inspectTMExtraction('preview',parsed);
   db.preview=parsed;
   state.importNotice={type:'preview',kind:audit.complete?'ready':'partial',manual:true,captureText:text,message:'Texto manual, origem não verificada. '+audit.message,missing:audit.missing,source:importedSourceSummary(payload)};
   state.tab='importar';state.importStage='preview';persist();render();notify('Texto analisado. Confirma o próximo adversário.');
  }catch(err){notify(err.message,true);}return;
 }
 if(action==='inspectSuggestion'||action==='compareFromDetail'){
  const p=el.dataset.playerid;
  if(!findPlayer(p))return;
  if(action==='inspectSuggestion'){state.detail=p;render();return;}
  state.compareA=p;state.position=POSITIONS.includes(el.dataset.pos)?el.dataset.pos:'DC';
  state.compareB=null;state.detail=null;state.tab='comparar';render();return;
 }
 if(action==='add'){state.edit='new';render();return;}
 if(action==='edit'){state.edit=state.detail;state.detail=null;render();return;}
 if(action==='delete'){if(confirm('Apagar este jogador?')){db.players=db.players.filter(p=>p.id!==state.detail);persist();state.detail=null;render();notify('Jogador removido.');}return;}
 if(action==='export'){downloadRoster(db.players);return;}
 if(action==='pasteImport'){try{acceptImport(importText($('jsonInput').value,'dados.json'));}catch(err){notify(err.message,true);}return;}
 if(action==='empty'){if(!confirm('Começar um plantel vazio? Exporta os dados atuais antes.'))return;db={...db,players:[],demo:false,updated:null,club:''};state.tab='plantel';state.formation='auto';persist();render();notify('Plantel vazio criado. Adiciona os teus jogadores.');return;}
 if(action==='demo'||action==='clear'){if(!confirm('Substituir o plantel atual pelos jogadores de demonstração? Exporta antes os dados que pretendes conservar.'))return;db={...db,players:demoPlayers,demo:true,updated:null,club:''};state.tab='analise';state.formation='auto';persist();render();return;}
}
function onChange(e){
 if(e.target.id==='formPlayerChoice'){
  state.formPlayerId=e.target.value;render();return;
 }
 if(e.target.id==='ratingEvidenceMatch'){
  state.ratingEvidenceMatchId=e.target.value;render();return;
 }
 if(e.target.id==='reviewVenue'||e.target.id==='reviewLevel'){
  const key=e.target.id==='reviewVenue'?'reviewVenue':'reviewLevel';state[key]=e.target.value;render();return;
 }
 if(e.target.hasAttribute('data-match-level')){
  const match=db.matchHistory.find(m=>m.id===e.target.dataset.matchLevel);
  if(match){match.opponentLevel=e.target.value;db.matchHistory=sanitizeOwnMatches(db.matchHistory);persist();render();notify('Classificação do adversário atualizada.');}
  return;
 }
 if(['opponentName','opponentDate','opponentVenue','opponentNotes'].includes(e.target.id)){
  const key={opponentName:'name',opponentDate:'date',opponentVenue:'venue',opponentNotes:'notes'}[e.target.id];
  if(key==='name'&&db.opponent.name!==e.target.value.trim()){delete db.profileSkip;delete db.opponent.previewEvidence;delete db.opponent.flanks;}
  db.opponent[key]=e.target.value.trim().slice(0,key==='notes'?350:110);persist();render();return;
 }
 if(e.target.id==='rivalCountry'){db.rivalCountry=e.target.value.trim().toLowerCase().slice(0,12);persist();render();return;}
 if(e.target.id==='clubCountry'){db.clubCountry=e.target.value.trim().toLowerCase();persist();render();return;}
 if(e.target.id==='foreignLimit'){db.maxForeigners=Number(e.target.value);persist();render();return;}
 if(e.target.hasAttribute('data-tactic-slot')&&state.tacticDraft){
  state.tacticDraft.name=$('tacticName')?.value??state.tacticDraft.name;
  const i=Number(e.target.dataset.tacticSlot);if(i>=1&&i<=10&&POSITIONS.includes(e.target.value)&&e.target.value!=='GK'){
   state.tacticDraft.positions[i]=e.target.value;render();
  }return;
 }
 if(e.target.id==='devLevel'){state.devLevel=e.target.value;render();return;}
 if(e.target.id==='devPlayer'){state.devPlayer=e.target.value;state.devRole='auto';render();return;}
 if(e.target.id==='devRole'){state.devRole=e.target.value;render();return;}
 if(e.target.id==='devPosition'){state.devPosition=e.target.value;render();return;}
 if(e.target.id==='formationChoice'){state.formation=e.target.value;render();}if(e.target.id==='roleChoice'){state.position=e.target.value;state.compareA=null;state.compareB=null;render();}if(e.target.id==='compareA'||e.target.id==='compareB'){state[e.target.id]=e.target.value;render();}}
function onSubmit(e){
 if(e.target.matches('form.rivalProfile')){
  e.preventDefault();updateRivalProfile(e.target.dataset.key,Object.fromEntries(new FormData(e.target)));return;
 }
 if(e.target.id==='duelForm'){
  e.preventDefault();
  const data=new FormData(e.target);
  const flanks={name:db.opponent.name,date:db.opponent.date};
  for(const k of ['L','R']){
   const name=String(data.get('name'+k)||'').trim().slice(0,70),pac=Number(data.get('pace'+k));
   if(!name&&!pac)continue;
   if(!name||!Number.isInteger(pac)||pac<1||pac>20){notify('Indica nome e velocidade de 1 a 20 ou deixa ambos em branco.',true);return;}
   flanks[k]={name,pac};
  }
  db.opponent.flanks=flanks;persist();render();notify('Duelos atualizados.');return;
 }
 if(e.target.matches('form.fitnessEntry')){
  e.preventDefault();
  const {game,pid}=e.target.dataset;
  const row=db.matchHistory.find(m=>m.id===game)?.playerRatings?.find(x=>x.playerId===pid);
  if(!row)return;
  const value=percent(new FormData(e.target).get('fitness'));
  if(value===null)delete row.fitness;else row.fitness=value;
  persist();render();notify('Condição atualizada.');return;
 }
 if(e.target.dataset.directorId){
  e.preventDefault();
  const id=String(e.target.dataset.directorId);
  if(!db.players.some(p=>String(p.id)===id))return;
  const data=Object.fromEntries(new FormData(e.target).entries());
  db.directorProfiles={...db.directorProfiles,[id]:data};
  persist();render();notify('Dados do Diretor desportivo guardados.');return;
 }
 if(e.target.id==='matchRatingEvidenceForm'){
  e.preventDefault();
  try{
   const data=Object.fromEntries(new FormData(e.target).entries());
   const match=db.matchHistory.find(m=>m.id===data.matchId);
   const item=match?.reportEvidence?.ratings?.[Number(data.evidenceIndex)];
   const player=db.players.find(p=>String(p.id)===data.playerId);
   if(!match||!item||!player)throw Error('Confirma o jogo, a nota e o jogador do teu plantel.');
   const origin=match.reportEvidence.sourceKind==='manual'?'texto-confirmado':'tm-confirmado';
   const current=match.playerRatings||[];
   if(current.some(r=>r.playerId===String(player.id))&&!confirm('Já existe uma nota deste jogador neste jogo. Substituir?'))return;
   const parsed=normalizePlayerMatchRating({...current.find(x=>x.playerId===String(player.id)),...item,playerId:player.id,playerName:player.name,rating:item.rating,origin});
   if(!current.some(r=>r.playerId===parsed.playerId)&&current.length>=30)throw Error('Limite de 30 classificações por jogo.');
   match.playerRatings=sanitizePlayerMatchRatings([parsed,...current.filter(r=>r.playerId!==parsed.playerId)]);
   state.ratingEvidenceMatchId=match.id;state.formPlayerId=String(player.id);
   persist();render();notify('Classificação associada ao jogador e evolução atualizada.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(e.target.id==='matchRatingForm'){
  e.preventDefault();
  try{
   const data=Object.fromEntries(new FormData(e.target).entries());
   const match=db.matchHistory.find(x=>x.id===data.matchId);
   const player=db.players.find(x=>String(x.id)===data.playerId);
   if(!match||!player)throw Error('Seleciona um jogo e um jogador válido do plantel.');
   const parsed=normalizePlayerMatchRating({...match.playerRatings?.find(x=>x.playerId===String(player.id)),playerId:player.id,playerName:player.name,rating:data.rating,origin:'manual'});
   const previous=match.playerRatings||[];
   if(previous.some(x=>x.playerId===parsed.playerId)&&!confirm('Já existe uma nota desse jogador para este jogo. Substituir?'))return;
   if(!previous.some(x=>x.playerId===parsed.playerId)&&previous.length>=30)throw Error('Limite de 30 classificações por jogo.');
   match.playerRatings=sanitizePlayerMatchRatings([parsed,...previous.filter(x=>x.playerId!==parsed.playerId)]);
   persist();render();
   notify('Nota individual guardada e evolução atualizada.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(e.target.id==='matchReportForm'){
  e.preventDefault();
  const draft=state.reportDraft;
  if(!draft){notify('Não existe um relatório pendente.',true);return;}
  try{
   const data=Object.fromEntries(new FormData(e.target).entries());
   if(!['casa','fora'].includes(data.venue))throw Error('Confirma se jogaste em casa ou fora.');
   const scoreHome=Number(data.homeGoals),scoreAway=Number(data.awayGoals);
   if(!Number.isInteger(scoreHome)||!Number.isInteger(scoreAway)||scoreHome<0||scoreAway<0||scoreHome>30||scoreAway>30)
    throw Error('Resultado inválido.');
   if(!data.date||!data.opponent||!data.formation)throw Error('Confirma data, adversário e formação usada.');
   const nameKey=value=>String(value||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-PT').replace(/\s+/g,' ');
   const existing=db.matchHistory.find(m=>m.date===data.date&&nameKey(m.opponent)===nameKey(data.opponent));
   if(existing&&!confirm('Já existe um jogo com este adversário nesta data. Atualizar o resultado e anexar o relatório, preservando o onze confirmado e o plano original?'))return;
   const selectedPlan=data.planId||existing?.planId||'';
   if(selectedPlan){
    const plan=db.matchPlans.find(x=>x.id===selectedPlan);
    if(!plan||plan.matchDate!==data.date)throw Error('O plano escolhido não corresponde à data do jogo.');
    if(db.matchHistory.some(m=>m.id!==existing?.id&&m.planId===selectedPlan))throw Error('Este plano já foi utilizado noutro resultado.');
   }
   const stats=confirmedStats(data);
   const playerRatings=[...(existing?.playerRatings||[])];
   const pool=db.demo?[]:db.players;
   const ids=suggestions(draft.ratings,pool);
   for(const [i,row] of draft.ratings.entries()){
    if(!data['link_'+i])continue;
    const player=pool.find(p=>String(p.id)===ids[i]&&ids[i]===data['link_'+i]);
    if(!player)throw Error('Confirma novamente o jogador no plantel.');
    const pos=playerRatings.findIndex(x=>x.playerId===String(player.id));
    if(pos>=0&&playerRatings[pos].rating!==row.rating&&!confirm('Substituir a nota de '+player.name+'?'))continue;
    const item=normalizePlayerMatchRating({...row,fitness:percent(data['fit_'+i])??playerRatings[pos]?.fitness,playerId:player.id,playerName:player.name,rating:row.rating,origin:draft.sourceKind==='manual'?'texto-confirmado':'tm-confirmado'});
    if(pos>=0)playerRatings[pos]=item;
    else playerRatings.push(item);
   }
   if(playerRatings.length>30)throw Error('Máximo de 30 notas por jogo.');
   const evidence=sanitizeMatchReportEvidence({...draft,stats});
   if(existing?.reportEvidence&&evidence){
    const old=existing.reportEvidence;
    evidence.stats={...old.stats,...stats};
    for(const k of ['events','ratings'])if(!evidence[k].length)evidence[k]=old[k];
   }
   const raw={...(existing||{}),id:existing?.id||'own-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),
    date:data.date,opponent:data.opponent,formation:data.formation,venue:data.venue,
    opponentLevel:existing?.opponentLevel||'desconhecido',gf:data.venue==='casa'?scoreHome:scoreAway,
    ga:data.venue==='casa'?scoreAway:scoreHome,planId:selectedPlan,
    notes:data.notes||existing?.notes||'',playerRatings,reportEvidence:evidence};
   const match=normalizeOwnMatch(raw);
   db.matchHistory=sanitizeOwnMatches([match,...db.matchHistory.filter(m=>m.id!==match.id)]);
   state.reportDraft=null;state.importNotice=null;state.tab='resultados';state.importStage='post';persist();render();notify(existing?'Relatório anexado ao jogo existente.':'Resultado e notas selecionadas guardados.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(e.target.id==='actualElevenForm'){
  e.preventDefault();
  const match=db.matchHistory.find(m=>m.id===state.actualElevenMatch);
  const plan=db.matchPlans.find(p=>p.id===match?.planId);
  if(!match||!plan){notify('Plano ou jogo não encontrado.',true);return;}
  try{
   const candidates=new Map(actualElevenCandidates(match,plan).map(p=>[p.id,p]));
   const selected=new FormData(e.target).getAll('actualPlayer').map(String);
   const starters=normalizeActualStarters(selected.map(id=>{
    const player=candidates.get(id);
    if(!player)throw Error('Seleciona apenas jogadores identificados no plantel ou no plano.');
    return {id:player.id,name:player.name};
   }));
   db.matchHistory=sanitizeOwnMatches(db.matchHistory.map(m=>m.id===match.id?{...m,actualStarters:starters}:m));
   state.actualElevenMatch=null;state.actualElevenSuggestion=null;persist();render();notify('Onze utilizado guardado. Comparação com o plano atualizada.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(e.target.id==='pregamePlanForm'){
  e.preventDefault();
  const data=Object.fromEntries(new FormData(e.target).entries());
  const today=new Date().toISOString().slice(0,10);
  if(String(data.matchDate||'')<today){notify('Guarda um plano para hoje ou para um jogo futuro.',true);return;}
  const options={maxForeigners:db.maxForeigners,clubCountry:db.clubCountry};
  const candidates=compareFormations(db.players,db.formations,options);
  const chosen=state.formation==='auto'?candidates[0]:candidates.find(x=>x.name===state.formation)||candidates[0];
  try{
   const plan=createMatchPlan({id:'rjp-plan-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),opponent:data.opponent,matchDate:data.matchDate,lineup:chosen});
   const e=linkedPreview(db.opponent);
   if(e&&!e.date&&e.opponent===data.opponent.trim()&&confirm('Associar a antevisão sem data a este jogo de '+data.matchDate+'?')){
    db.opponent.date=e.date=data.matchDate;
   }
   if(!db.demo)plan.fitness=planFitness(db.players);
   const snap=snapshot(db.opponent,data,db.demo?[]:db.players);
   if(snap)plan.preview=snap;
   db.matchPlans=sanitizeMatchPlans([plan,...db.matchPlans]);
   persist();state.tab='resultados';render();notify('Onze recomendado guardado para comparação pós-jogo.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(e.target.id==='ownMatchForm'){
  e.preventDefault();
  const raw=Object.fromEntries(new FormData(e.target).entries());
  raw.id='own-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
  try{
   const match=normalizeOwnMatch(raw);
   if(match.planId){
    const plan=db.matchPlans.find(x=>x.id===match.planId);
    if(!plan)throw Error('Plano pré-jogo inexistente.');
    if(db.matchHistory.some(m=>m.planId===match.planId))throw Error('Este plano já está associado a outro jogo.');
    if(plan.matchDate!==match.date)throw Error('A data do resultado não coincide com o plano selecionado.');
   }
   db.matchHistory=sanitizeOwnMatches([match,...db.matchHistory]);
   persist();render();notify('Resultado guardado. Estatísticas atualizadas.');
  }catch(error){notify(error.message,true);}
  return;
 }
 if(e.target.id==='investmentForm'){
  e.preventDefault();const raw=Object.fromEntries(new FormData(e.target).entries());
  const previous=db.investments.find(c=>c.id===state.investmentEdit);
  raw.id=previous?.id||`tm-scout-${Date.now()}`;
  raw.createdAt=previous?.createdAt||new Date().toISOString().slice(0,10);
  try{
   const candidate=investmentCandidate(raw);
   db.investments=db.investments.filter(c=>c.id!==candidate.id);
   db.investments.unshift(candidate);
   db.investments=db.investments.slice(0,100);
   state.marketDraft=null;state.investmentEdit=null;persist();render();notify('Oportunidade guardada. A análise financeira foi atualizada.');
  }catch(err){notify(err.message,true);}return;
 }
 if(e.target.id==='previewConfirmForm'){
  e.preventDefault();
  const v=Object.fromEntries(new FormData(e.target).entries());
  const name=String(v.name||'').trim().slice(0,110);
  if(!['casa','fora'].includes(v.venue)){notify('Confirma se jogas em casa ou fora.',true);return;}
  if(name.length<3){notify('Confirma o nome do adversário.',true);return;}
  if(db.opponent.matches.length&&(!db.opponent.name||db.opponent.name.toLocaleLowerCase('pt-PT')!==name.toLocaleLowerCase('pt-PT'))){
   if(!confirm('Este é outro adversário. Limpar os jogos anteriores registados para não misturar equipas?'))return;
   db.opponent.matches=[];db.rivalRoster=[];db.rivalCountry='';
  }
  const prior=linkedPreview(db.opponent);
  const sameMatch=db.opponent.name===name&&db.opponent.date===(v.date||'')&&db.opponent.venue===v.venue;
  if(!sameMatch){delete db.opponent.flanks;delete db.profileSkip;}

  db.opponent.name=name;db.opponent.date=String(v.date||'').slice(0,10);
  db.opponent.venue=v.venue==='fora'?'fora':'casa';
  const note=String(v.notes||'').trim();if(note)db.opponent.notes=note.slice(0,350);
  db.opponent.previewEvidence={side:['0','1'].includes(v.ownSide)?Number(v.ownSide):-1,opponent:name,date:db.opponent.date,venue:db.opponent.venue,predicted:db.preview?.opponent===name?db.preview?.predicted:null,title:db.preview?.title||'',indicators:(db.preview?.indicators||[]).slice(0,6),capturedAt:db.preview?.capturedAt||'',source:db.preview?.url||''};
  if(sameMatch&&prior?.observed)db.opponent.previewEvidence.observed=prior.observed;
  if(db.opponent.previewEvidence.predicted){state.tab='adversario';state.formation='auto';}
  db.preview=null;state.importNotice=null;persist();render();notify('Próximo adversário confirmado. Plano pré-jogo atualizado.');return;
 }
 if(e.target.id==='opponentGameForm'){
  e.preventDefault();try{
   if(db.opponent.matches.length>=15)throw new Error('Máximo de 15 jogos por adversário.');
   const value=Object.fromEntries(new FormData(e.target).entries());
   value.id=`op-${Date.now()}-${db.opponent.matches.length}`;
   db.opponent.matches.unshift(normalizeOpponentGame(value));persist();render();notify('Jogo registado e relatório atualizado.');
  }catch(error){notify(error.message,true);}return;
 }
 if(e.target.id!=='playerForm')return;e.preventDefault();const raw=Object.fromEntries(new FormData(e.target).entries());raw.id=state.edit==='new'?'user-'+Date.now():state.edit;const p=normalizePlayer(raw);
 if(!p){notify('Confirma a posição e preenche pelo menos um atributo.',true);return;}
 if(state.edit==='new'){db.players.push(p);}else{const i=db.players.findIndex(x=>x.id===state.edit);if(i>=0)db.players[i]=p;}
 db.updated=new Date().toISOString();state.edit=null;persist();render();notify('Jogador guardado.');}
document.addEventListener('click',onClick);
document.addEventListener('change',onChange);
document.addEventListener('submit',onSubmit);
document.addEventListener('resume',()=>{setTimeout(consumeNativeImport,100);});
window.addEventListener('focus',()=>{if(isNative)consumeNativeImport();});
if(isNative){document.addEventListener('visibilitychange',()=>{if(!document.hidden)consumeNativeImport();});setInterval(()=>{if(!document.hidden)consumeNativeImport();},5000);setTimeout(consumeNativeImport,250);}
if(!isNative&&'serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
render();
if(isNative){
 TMBridge.getCapabilities().then(info=>{
  if(info?.domMatchCapture)state.nativeDomMatchCapable=true;
  if(info?.focusedImport)state.nativeFocusedImport=true;
  render();
 }).catch(()=>{ /* APK mais antiga: mantém importação textual como alternativa. */ });
}

let otaBusy=false;
document.addEventListener('click',async e=>{
 if(!e.target.closest('#otaCheck')||otaBusy)return;
 if(!isNative){location.reload();return;}
 otaBusy=true;
 try{
 let latest='';
 const update=await checkOtaUpdate(v=>{latest=v;});
 const versions='Instalada '+APP_VERSION+' · Publicada '+latest;
 if(!update){notify(versions+' · Sem atualização disponível.');return;}
 if(confirm(versions+'\nInstalar atualização '+update.version+'?')){persist();await installOtaUpdate(update);}
 }catch(err){notify('OTA: '+err.message,true);}finally{otaBusy=false;}
});
if(isNative)confirmOtaReady().catch(err=>console.warn('OTA readiness',err));

function loadMarketDraft(raw){let p;try{const j=JSON.parse(raw);const data=j.player||j.players_ar||j.players||j;if(Array.isArray(data)){if(data.length!==1)throw Error('Importa apenas um jogador.');p=data[0];}else p=data;}catch(err){if(! (err instanceof SyntaxError))throw err;const rows=importText(raw,'jogador.csv');if(rows.length!==1)throw Error('Importa apenas um jogador.');p=rows[0];}const c=investmentCandidate(p);state.marketDraft=c;state.investmentEdit='new';state.tab='investir';render();notify('Jogador importado. Confirma preços e datas antes de guardar.');}
document.addEventListener('change',async e=>{if(e.target.id!=='marketImportFile')return;const f=e.target.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error('Máximo 1 MB.');loadMarketDraft(await f.text());}catch(err){notify(err.message,true);}});
