import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const native=fs.readFileSync(new URL('../android-custom/pt/rjp/tmtactics/TmBrowserActivity.java',import.meta.url),'utf8');
const plugin=fs.readFileSync(new URL('../android-custom/pt/rjp/tmtactics/TMBridgePlugin.java',import.meta.url),'utf8');
test('botões pré e pós-jogo disparam captura TM real, não só mostram texto',()=>{
 assert.match(app,/data-action="importTMPreview"/);
 assert.match(app,/data-action="importTMPost"/);
 assert.match(app,/beginTMMatchImport\('preview'\)/);
 assert.match(app,/beginTMMatchImport\('post'\)/);
 assert.match(app,/TMBridge\.consumePreview\(\)/);
 assert.match(app,/routeTMCapture\(payload,pending\|\|\{\}\)/);
});
test('fluxo nativo conserva intenção e orienta as APK antigas',()=>{
 assert.match(app,/type,createdAt:Date\.now\(\)/);
 assert.match(app,/state\.nativeFocusedImport/);
 assert.match(app,/\?\(type==='preview'\?'preview':'report'\):'home'/);
 assert.match(native,/focusedPreview\?"⇩ IMPORTAR PRÉ-JOGO"/);
 assert.match(native,/focusedReport\?"⇩ IMPORTAR PÓS-JOGO"/);
 assert.match(native,/focusedImport\.setOnClickListener/);
 assert.match(plugin,/ret\.put\("focusedImport",true\)/);
});
test('o WebView captura texto visível e referências, sem credenciais, nem guardar sem confirmar',()=>{
 assert.match(native,/document\.body\.innerText/);
 assert.match(native,/captureType:'preview'/);
 assert.match(native,/captureType:'post'/);
 assert.match(native,/!reportHeader\|\|!ratingsHeader/);
 assert.match(app,/id="previewConfirmForm"/);
 assert.match(app,/id="matchReportForm"/);
 assert.doesNotMatch(native,/getCookie\s*\(/);
});
test('o resultado só entra no histórico depois da confirmação',()=>{
 assert.match(app,/if\(e\.target\.id==='matchReportForm'\)/);
 assert.match(app,/db\.matchHistory=sanitizeOwnMatches/);
 assert.match(app,/if\(e\.target\.id==='previewConfirmForm'\)/);
 assert.match(app,/db\.opponent\.name=name/);
});
