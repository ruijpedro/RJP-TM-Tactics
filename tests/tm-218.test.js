import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePreviewCapture} from '../src/preview.js';
import {routeTMCapture} from '../src/tm-capture-route.js';
const title='Match * Clube A vs. Clube B * TrophyManager.com',club='Clube B',url='https://trophymanager.com/matches/123/';
const text='Clube A\n(CA)\n0 - 0\nClube B\n(CB)\nKick-off in: 1d\u00a023h\nEstádio\nConfrontos Anteriores\nChat\nGRS. Um\nSubT. Dois\nClube B\nClube A\n11\nOnze iniciais previstos\nGRV. Três\nSubD. Quatro';
const read=text=>routeTMCapture({url,title,text},{type:'preview',club});
test('0-0 com contagem e separador de navegação preserva as duas listas',()=>{
 assert.equal(read(text),'preview');
 const p=parsePreviewCapture({url,title,text},club);
 assert.deepEqual([p.opponent,p.venue,p.date,p.countdown],['Clube A','fora','','1d 23h']);
 assert.deepEqual(p.predicted.sides.map(s=>[s.starters.length,s.subs.length]),[[1,1],[1,1]]);
});
test('contagem decrescente não prevalece sobre direto, equipas divergentes ou resultado',()=>{
 for(const bad of [text+'\nEm direto',text.replace('0 - 0','1 - 0'),text.replace('Clube A','Outro'),text.replace('1d\u00a023h','0m'),text.replace('Kick-off in','Tempo'),text+'\n2-1',text+'\nFim do jogo'])assert.throws(()=>read(bad),{code:'marcador-detetado'});
});
