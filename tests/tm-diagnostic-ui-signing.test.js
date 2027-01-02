import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const android=fs.readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8');
const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
test('UI oferece diagnóstico de captura voluntariamente e não o envia em segundo plano',()=>{
 assert.match(app,/data-action="copyImportDiagnostic"/);
 assert.match(app,/if\(action==='copyImportDiagnostic'\)/);
 assert.match(app,/createTMShareableDiagnostic\(state\.importNotice/);
 assert.match(app,/navigator\.clipboard\.writeText\(json\)/);
 assert.doesNotMatch(app,/fetch\([^)]*diagnostic/);
});
test('os campos em falta são registados nos dois tipos de importação',()=>{
 assert.match(app,/type:'preview',message:audit\.message,missing:audit\.missing,source/);
 assert.match(app,/type:'post',message:audit\.message,missing:audit\.missing,source/);
 assert.match(app,/routeTMCapture\(payload,pending\|\|\{\}\)/);
});
test('segredo de assinatura incorreto falha: nunca muda silenciosamente a identidade Android',()=>{
 assert.match(android,/Segredo RJP_ANDROID_DEBUG_KEYSTORE_BASE64 inválido/);
 assert.match(android,/Segredo RJP_ANDROID_DEBUG_KEYSTORE_BASE64 inválido[^\n]*\n\s*exit 1/);
 assert.match(android,/RJP_ANDROID_EXPECTED_CERT_SHA256/);
 assert.match(android,/O certificado não corresponde ao certificado esperado/);
 assert.match(android,/Não instalar sobre a aplicação atual nem desinstalar/);
 assert.doesNotMatch(android,/Pode exigir desinstalar/);
});
test('a versão OTA mantém dados locais e a versão nativa sem instalação limpa',()=>{
 assert.equal(pkg.version,'2.1.14');
 assert.match(app,/const STORAGE='rjp_tm_tactics_v1'/);
 assert.match(app,/data-tab="director"/);
 assert.match(app,/data-tab="clube"/);
 assert.match(app,/data-action="importTMPreview"/);
 assert.match(app,/data-action="importTMPost"/);
});
