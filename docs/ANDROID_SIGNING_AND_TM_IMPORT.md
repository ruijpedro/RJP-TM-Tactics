# Assinatura Android — atualização sem perder os dados

A aplicação Android usa o identificador `pt.rjp.tmtactics`. O sistema Android só permite instalar uma atualização por cima da mesma aplicação se o **certificado de assinatura for compatível**. Uma compilação bem-sucedida e uma OTA bem-sucedida não provam essa compatibilidade.

## Estado e regras de segurança

- A atualização OTA modifica o conteúdo web na APK instalada; não substitui classes nativas como `TMBridgePlugin` ou o navegador Android.
- Sem o `RJP_ANDROID_DEBUG_KEYSTORE_BASE64` original, o GitHub Actions compila uma APK **de teste** com chave temporária, identificada no artifact. **Não desinstalar a app atual para instalar esta APK**.
- Se o segredo de keystore estiver preenchido mas inválido, o workflow **falha**. Nunca o substitui silenciosamente por uma chave diferente.
- A confirmação do fingerprint instalado exige comparar o SHA-256 público do certificado da app atual com o da nova APK; **não basta coincidirem package name ou versão**.

## Comparação de certificados (computador com Android SDK/ADB)

1. Liga o Android ao computador com depuração USB autorizada pelo proprietário e obtém a localização da APK instalada:

   `adb shell pm path pt.rjp.tmtactics`

2. Obtém o `base.apk` correspondente com `adb pull` (o caminho exato vem do comando anterior). Em instalações com múltiplos APK, usa a APK base para o fingerprint. Se o Android impedir a cópia, é necessária outra forma legítima de obter o certificado público — não requer root.
3. Identifica o certificado público da instalação:

   `apksigner verify --print-certs base.apk`

   Procura `Signer #1 certificate SHA-256 digest`.

4. Compara com o campo `Certificate SHA-256` do artifact **RJP-TM-Tactics-Assinatura-Publica** da execução GitHub Actions.

## Recuperar chave original

Se tiveres a keystore que **assinou a APK instalada** (não outra keystore com o mesmo alias), coloca os bytes originais em Base64 num **GitHub Actions Secret**, diretamente nas definições privadas do repositório, com o nome `RJP_ANDROID_DEBUG_KEYSTORE_BASE64`.

O workflow de debug atual espera **alias** `androiddebugkey` e **password da keystore** `android`. Não tentes encaixar uma chave de release diferente nesse formato. O segredo opcional `RJP_ANDROID_EXPECTED_CERT_SHA256` deve receber o fingerprint público obtido da aplicação instalada; o workflow aborta se o certificado não corresponder.

**Nunca** enviar a chave privada, passwords ou os bytes Base64 num issue, chat, email ou comentário de Pull Request.

Se a chave original tiver sido criada temporariamente num runner de GitHub Actions e não tiver sido preservada, **não é possível reconstruir a chave privada a partir da APK ou do certificado público**. Nesse caso, fazer exportação de backup e **confirmar a restauração**, antes de considerar uma instalação limpa com chave permanente.

## Validação das importações de jogos

A app permite `Importar TM → Pré-jogo / Pós-jogo` no navegador integrado. Depois de capturar a página, o aviso de estado terá **Copiar diagnóstico técnico**. Esse JSON contém apenas tipo, estado, indicadores estruturais e campos encontrados/em falta — sem equipas, nomes, URLs ou texto original.

Partilha esse diagnóstico para identificarmos o campo ou tipo de página que falta. Ele não comprova que os dados estão corretos; deves confirmar o resultado, a data e os clubes visualmente antes de guardar. Não são recolhidos dados de sessões autenticadas sem a tua ação no navegador.
