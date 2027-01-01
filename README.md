## V2.1.3 — Pós-jogo na APK com navegador antigo (01/01/2027)

- A aplicação mantém o botão **«⚽ Importar Pós-jogo»** no topo de Importar TM. Nas APK anteriores, antes de abrir o Trophy Manager, explica que o botão nativo **«⇩ Ler antevisão»** da versão apresentada pelo utilizador pode recolher o texto do relatório. O pedido de importação guardado no JavaScript encaminha essa captura para o parser de Pós-jogo, **se** a página contiver as secções necessárias.
- O botão nativo «⇩ IMPORTAR PÓS-JOGO» continua a necessitar de uma APK com o módulo Android atualizado; a OTA não modifica código Java/Android e não o promete criar.
- A alternativa por **texto copiado** deixa de estar escondida num painel expansível: fica sempre visível em Pós-jogo, com «Colar texto copiado e analisar» (se permitido pela WebView) e área de texto para colagem manual se o Android bloquear a leitura da área de transferência.
- O relatório colado é analisado com o mesmo parser de jogos finais e é sempre marcado como **origem não verificada**. Exige revisão de equipas, data, resultado, formação e estatísticas antes de guardar. O diagnóstico assinala campos que ficaram por identificar.
- Mensagens de erro orientam explicitamente a alternativa e não indicam que o importador tenha funcionado sem dados reais.
- Preserva `pt.rjp.tmtactics`, `rjp_tm_tactics_v1`, plantel, Diretor 2.0, histórico, notas e toda a funcionalidade OTA. Não instala nem substitui APKs, porque o segredo de assinatura Android permanece inválido.

## V2.1.2 — Botão Pós-jogo sempre visível (01/01/2027)

- **Importar TM** apresenta imediatamente três botões de grande dimensão: «Importar Pré-jogo», «Importar Pós-jogo» e «Importar Plantel». Em telemóveis os botões aparecem em linhas separadas, evitando que fiquem escondidos ou cortados.
- «Importar Pós-jogo» inicia diretamente a captura do relatório de um jogo concluído através do navegador TM integrado; a seleção e confirmação das equipas, resultado, formação e estatísticas permanecem obrigatórias antes de guardar.
- Permanecem acessíveis as áreas de Pré-jogo, Pós-jogo e Plantel para rever dados e utilizar o método alternativo de texto colado. Não é preciso entrar no separador Pós-jogo para conseguir abrir o respetivo botão de importação.
- Não há alterações ao módulo Android nativo: é uma atualização de interface/WebApp compatível com OTA e mantém a mesma chave de armazenamento `rjp_tm_tactics_v1`, plantel, Diretor e histórico.
- A captura efetiva do HTML autenticado continua dependente das funcionalidades disponíveis na APK nativa instalada. O teste com o utilizador permanece necessário; a existência do botão não constitui por si só prova de importação integral.

## V2.1.1 — Diagnóstico partilhável Pré/Pós-jogo e assinatura Android protegida (01/01/2027)

- Em **Importar TM**, o aviso da última captura dispõe agora de **«Copiar diagnóstico técnico»**. O conteúdo é criado apenas quando o utilizador toca e inclui o estado da captura (aguardando/parcial/concluída/falhada), tipo, tamanho aproximado do texto e indicação de campos reconhecidos/em falta. Não inclui clubes, jogadores, resultados, URLs, parâmetros, identificadores, cookies nem texto original da página.
- O relatório e o Preview continuam a exigir confirmação explícita; o diagnóstico ajuda a depurar o HTML real do TM sem publicar a sessão privada.
- No workflow da APK, um segredo de assinatura persistente configurado mas inválido **interrompe a compilação**. O workflow deixa de o substituir silenciosamente por uma chave temporária.
- Quando não existe chave original, a APK continua exclusivamente para testes. **Não instalar por cima nem desinstalar a app atual para a substituir.** Guia de verificação do fingerprint do certificado e migração segura em `docs/ANDROID_SIGNING_AND_TM_IMPORT.md`.
- Não altera o identificador Android `pt.rjp.tmtactics`, a chave de dados `rjp_tm_tactics_v1`, nem as classificações, táticas, histórico de jogos, Diretor desportivo, dados de mercado ou painel Clube.
- Estes testes não substituem a validação de uma captura efetiva no telemóvel. A nova função não declara concluída uma importação que esteja pendente ou incompleta.

## V2.1.0 — Clube, comparação tática e reconciliação do Diretor 2.0 (01/01/2027)

- Esta versão parte do código de Pré-jogo/Pós-jogo 1.10.14, preserva a importação real e incorpora os módulos do Diretor desportivo já divulgados na OTA 2.0.0. Corrige a divergência histórica entre o ramo principal e a publicação 2.0.0.
- Novo separador **Clube**, exclusivamente com indicadores **locais** do plantel e dos jogos confirmados: jogadores disponíveis, índice RJP do melhor onze, últimos cinco jogos registados, golos, evolução por ano civil, três jogadores mais bem pontuados e comparação das formações.
- Os indicadores de forma não incluem jogos ausentes do histórico. O índice do XI é uma média ajustada de notas heurísticas RJP (0–100), **não** o motor oficial, o Club Power, REC, R5 ou uma probabilidade de vencer.
- A comparação de formações apresenta adequação média, número de jogadores utilizados fora da posição natural e perda técnica por adaptação posicional. Expõe a metodologia e permite abrir a tática para ver o onze detalhado. Não modifica táticas no TM.
- **Diretor desportivo recuperado da versão 2.0.0:** sucessão interna, análise de vendas, simulação conjunta, dados financeiros facultativos e cenários de valorização a três épocas (taxas inseridas pelo utilizador, não previsões). Dados desconhecidos continuam desconhecidos.
- Preserva `pt.rjp.tmtactics`, `rjp_tm_tactics_v1`, plantel, relatórios, avaliações, onze real, táticas, histórico de mercado e dados do Diretor existentes nos backups.
- O Club Card e Tactics Pro do FC Random são apenas referências de organização visual. Nenhum código, marca ou algoritmo proprietário foi copiado. Palmarés, estádio e classificação oficial ficam por preencher enquanto não houver fontes validadas.

## V1.10.14 — Diagnóstico de importação real e proteção contra dados incompletos (12/12/2026)

- Os botões de Pré-jogo e Pós-jogo continuam a abrir o navegador TM e a importar a página após o toque voluntário de captura.
- Novo aviso no separador **Importar TM** para cada tentativa: **Aguardar captura / Página capturada / Página recebida parcialmente / Importação não concluída**, com opção de cancelar ou repetir a captura.
- Após regressar do navegador, a app apresenta o título da página, caminho do URL oficial (sem parâmetros nem hash) e quantidade de texto extraído. **Não guarda nem envia credenciais, cookies, HTML ou texto da página no diagnóstico.**
- Quando uma antevisão não permite identificar inequivocamente o adversário, o conteúdo parcial é apresentado para confirmação manual; nunca é guardado como adversário confirmado sem o utilizador validar.
- No relatório final, o motor identifica que campos foram efetivamente lidos (resultado, equipas, data, local) e assinala os que faltam. A submissão continua a exigir confirmação, incluindo formação e resultado.
- Corrigida a possibilidade de **leituras concorrentes** do TM pelos eventos de regresso à aplicação. O pedido de importação é conservado no máximo 60 minutos e recusado quando expirado.
- Mantém o mesmo armazenamento, appId, histórico, plantel, táticas, mecanismos OTA e suporte às APK antigas com ⇩ Preview/⇩ Jogo.
- **Testes automáticos são provas do código e das fixtures, não do HTML autenticado real do Trophy Manager.** A confirmação no telemóvel continua a ser necessária. Sem assinatura persistente original, não reinstalar uma APK compilada com chave temporária.

## V1.10.13 — Importar efetivamente Pré-jogo e Pós-jogo (12/12/2026)

- Dois botões explícitos no separador **Importar TM**: «⇩ Importar Pré-jogo do TM» e «⇩ Importar Pós-jogo do TM».
- Na APK Android, o botão abre o navegador integrado na sessão do TM. O utilizador navega até à página pretendida e toca no botão de captura da página, que **recolhe texto visível e referências DOM**. A captura regressa automaticamente à RJP para revisão. Não é uma ligação decorativa nem depende de copiar e colar quando os dados estão acessíveis no WebView.
- O fluxo conserva a **intenção pré/pós-jogo** antes de abrir o TM. Uma página de Preview nunca é classificada como relatório final; um marcador ao vivo ou página genérica não é aceite como jogo terminado. Em caso de texto ambíguo, a aplicação dá erro em vez de guardar uma importação falsa.
- **APK com módulo nativo 1.10.13:** no navegador aparece o botão em destaque «⇩ IMPORTAR PRÉ-JOGO» ou «⇩ IMPORTAR PÓS-JOGO», conforme o fluxo. A recolha só ocorre depois de o utilizador abrir a página e tocar no botão.
- **APK anterior compatível por OTA:** os novos botões da WebApp usam o navegador TM já existente; ao chegar à página, utiliza «⇩ Preview» ou «⇩ Jogo» conforme disponível. O código de OTA encaminha a captura pelo tipo pedido e valida os marcadores.
- Em Pré-jogo são recolhidos dados identificáveis do Preview para confirmar adversário, data e local, quando apresentados no TM. Em Pós-jogo, o relatório final é recolhido para confirmação de equipas, resultado, formação e estatísticas legíveis. Eventos/ratings ambíguos não são gravados como factos automaticamente.
- **Não é possível ler a sessão privada do Edge a partir da WebApp, nem obter dados autenticados sem abrir uma sessão própria no navegador integrado.** Não inclui um scraper em segundo plano ou alterações de equipas no TM.
- **Limitação de validação:** foram usados testes de fixtures sintéticas e compilação do código; a captura com o HTML autenticado real do TM precisa de ensaio na sessão do utilizador. Não prometer campos que a página não exponha.
- Mantém `pt.rjp.tmtactics`, `rjp_tm_tactics_v1`, dados do plantel, históricos, táticas, backup e compatibilidade OTA. Não reinstalar uma APK assinada por uma chave diferente da instalação existente.

## V1.10.12 — Alertas de rendimento rigorosos, apenas para jogadores reais (12/12/2026)

- Os alertas continuam exclusivamente dependentes dos **IDs dos jogadores existentes no plantel importado**. Os nomes fictícios de teste não existem na aplicação nem podem ser acrescentados por este módulo.
- A **Análise** apresenta agora uma síntese dos jogadores com duas notas registadas abaixo de 5,0, com acesso ao Pós-jogo para rever o histórico e as opções.
- **Registos completos até onde sabemos:** duas notas baixas sem jogos intermédios/posteriores registados sem avaliação → «Rever titularidade» e alternativa para comparação.
- **Registos com lacunas:** existem jogos intermédios ou posteriores da equipa sem avaliação do jogador → «Confirmar avaliações em falta», sem recomendação de substituição imediata. São mostradas lacunas e, quando conhecido, número de jogos em que foi titular e não existe nota.
- As alternativas continuam limitadas a jogadores disponíveis e posicionalmente compatíveis. O ecrã distingue o índice tático do titular e a diferença do possível substituto, evitando confundir a nota TM (0–10) com o índice RJP (0–100).
- O motor **não modifica o onze, não exclui jogadores e não recalibra atributos automaticamente**. Histórico incompleto pode impedir inferir as duas últimas partidas realmente disputadas.
- Preserva a chave de armazenamento `rjp_tm_tactics_v1`, o Android appId, os jogadores reais, os relatórios guardados, as táticas e o mecanismo OTA.

## V1.10.11 — Separador Importar TM e evolução individual (12/12/2026)

- Novo separador de acesso **Importar TM** na barra inferior, com três áreas **Pré-jogo / Preview**, **Pós-jogo / Relatório** e **Plantel**; mantém intactos os importadores anteriores e os backups.
- O Preview confirmado alimenta o Observador de adversários; o relatório pós-jogo exige verificação de data, clubes, resultado e formação antes de guardar. Os menus anteriores apontam para as novas áreas, sem duplicar grandes formulários.
- **Evolução de jogadores:** guarda classificação individual TM (0–10, uma decimal), por jogador identificado com ID e por jogo. Mantém históricos antigos, limita 30 notas por jogo e permite corrigir e remover entradas.
- A classificação detetada no texto do relatório pode ser associada manualmente a um jogador do teu plantel. Não inferimos nomes completos a partir de iniciais, nem misturamos automaticamente classificações dos dois clubes.
- Duas últimas notas registadas inferiores a **5,0** em partidas distintas ativam alerta **Rever titularidade**; mostra candidatos elegíveis para a mesma posição ordenados pelo índice tático RJP, permitindo comparar com o titular. Não exclui, substitui ou altera a equipa no TM automaticamente.
- Quando faltam dados de partidas intermédias, a aplicação não afirma que foram dois jogos consecutivos efetivamente disputados. Duas classificações são um sinal inicial, não evidência robusta de rendimento.
- Notas do TM (0–10) e índices heurísticos próprios RJP (0–100) permanecem explicitamente separados; não recalibramos pesos automaticamente.
- A interface continua disponível na APK pela atualização OTA e na WebApp. A assinatura Android original permanece por resolver, pelo que não se deve instalar uma APK com chave temporária por cima da aplicação existente.

## V1.10.10 — Importação alternativa WebApp e diagnóstico da assinatura (12/12/2026)

- **Avaliação pós-jogo → Importar relatório → Colar o texto do relatório:** permite analisar texto copiado do TM na WebApp ou na APK, sem acesso à sessão do navegador. O resultado continua a exigir confirmação explícita, incluindo formação, casa/fora e golos. Texto colado fica marcado como **origem não verificada**, mesmo quando tem aparência de relatório oficial.
- Nome do clube comparado por uma versão normalizada sem pontuação e espaços, para reconhecer variantes visíveis como `A.D.C.R.Pereira` e `A. D. C. R. Pereira` sem escolher o adversário arbitrariamente.
- Evidências dos jogos e backups identificam se a fonte foi captura direta no domínio oficial ou texto colado manualmente.
- GitHub Actions passa a calcular o **SHA-256 público do certificado da APK**, a disponibilizar o diagnóstico como artifact e a bloquear compilações quando é configurado um fingerprint de referência incompatível (`RJP_ANDROID_EXPECTED_CERT_SHA256`). Não carrega a chave privada no artifact.
- Uma chave temporária continua a gerar apenas APK de teste. **Não instalar por cima da aplicação existente sem confirmar que os certificados são iguais.** O histórico, plantel, táticas, chave de armazenamento e Android appId permanecem inalterados.
- A chave de assinatura original não pode ser recuperada automaticamente a partir do código. Configurar `RJP_ANDROID_DEBUG_KEYSTORE_BASE64` com a chave original e `RJP_ANDROID_EXPECTED_CERT_SHA256` com o certificado da APK já instalada, após confirmação independente.

## V1.10.9 — Importação do relatório final do jogo TM (12/12/2026)

- O ecrã **Avaliação pós-jogo** dispõe de **Importar relatório do Trophy Manager**. A captura voluntária pode ser feita em **⇩ Jogo** no navegador integrado atualizado (APK 1.10.8 ou posterior) ou por leitura textual **⇩ Preview** nas APK anteriores.
- Reconhece conservadoramente relatórios finalizados (marcadores «Relatório do Jogo» e «Relatório dos Jogadores»), resultado casa/fora, data do pontapé de saída, posse, remates e cartões, quando legíveis na página. Eventos e classificações são guardados apenas como indícios de texto sem atribuição automática a uma equipa.
- Mostra um **formulário obrigatório de revisão**. O treinador confirma adversário, data, local, resultado e formação realmente utilizada antes de guardar. Os 11 titulares continuam a exigir confirmação específica.
- Quando já existe resultado na mesma data e contra o mesmo adversário, pede autorização para anexar o relatório e atualizar os dados, preservando o plano e o onze previamente confirmado. Nunca duplica automaticamente o jogo.
- Evidência limitada do relatório guardada localmente e exportada nos backups existentes; preserva o `appId` Android, a chave de armazenamento e restantes funcionalidades.
- Captura não autenticada pelo utilizador, relatório de jogo em direto ou informações ambíguas não criam um resultado automaticamente. O novo botão nativo «⇩ Jogo» depende da instalação de uma APK com o módulo Android atualizado.

## V1.10.8 — Captura DOM de jogo TM na APK (12/12/2026)

- No navegador Android integrado, novo botão **⇩ Jogo** para capturar, mediante ação explícita, os IDs de jogador presentes em elementos da página oficial TM e marcadores DOM limitados.
- A captura processa apenas dados visíveis do domínio HTTPS oficial; não acede a cookies, passwords ou HTML integral, nem executa ações no jogo.
- O analisador associa IDs recolhidos ao plantel já importado, excluindo jogadores adversários sem ID no plantel. Distingue marcadores explícitos de titulares/banco quando existem; em caso de dúvida, exige seleção manual.
- Mesmo com 11 candidatos pré-selecionados, o utilizador tem de validar a identidade de todos os titulares antes de guardar o resultado.
- Fallback textual permanece disponível nas APK anteriores; a WebApp não acede à sessão do navegador do utilizador.
- **A funcionalidade nativa exige instalar uma nova APK compilada e compatível com a assinatura existente.** Uma OTA 1.10.8 isolada não acrescenta botões ou código Java ao navegador de uma APK anterior.
- Mantém `pt.rjp.tmtactics`, `rjp_tm_tactics_v1`, plantel, táticas, histórico de jogos e backups. Sem alteração aos pesos do motor tático.
- A compatibilidade com o DOM de relatórios reais do Trophy Manager ainda requer validação no terreno; a captura foi testada com casos sintéticos e necessita inspeção de uma página acessível na sessão autenticada.

## V1.10.7 — Comparar os 11 titulares efetivamente utilizados (12/12/2026)

**Integração com TM:** a APK reutiliza o navegador oficial interno já usado para importar o plantel. Em Análise, o botão **Consultar próximo Preview no TM** abre o TM para navegação em Calendário → próximo jogo → Preview → «Ler antevisão». Após confirmação no separador Adversário, nome e data ficam disponíveis como valores iniciais do plano pré-jogo. Esta navegação não é um acesso direto garantido à página específica do encontro.

Para jogos terminados associados a um plano, o botão **Procurar titulares no TM** permite abrir o relatório do jogo na APK e tocar na opção existente «Ler antevisão». O texto é analisado localmente para sugerir nomes do nosso plantel. Só há pré-seleção se existir um cabeçalho explícito de titulares e exatamente 11 nomes reconhecidos; a confirmação continua sempre manual. Não há recolha de cookies, passwords ou consulta automática de uma API não autorizada. A WebApp e páginas sem dados legíveis continuam a permitir registo manual. A leitura real de diferentes páginas TM exige validação em dispositivo.



- Nos jogos com plano pré-jogo associado, o histórico permite **registar ou rever manualmente os 11 titulares reais** por seleção de jogadores do plantel, incluindo atletas guardados no plano original.
- Botão opcional para preencher com o onze recomendado, exigindo confirmação do utilizador antes de guardar. **Nunca assume que o onze sugerido foi efetivamente utilizado.**
- Deteta coincidência dos 11 jogadores por ID, independentemente da ordem, e mostra quantos coincidiram, quem entrou e quem saiu.
- Relatórios separam onzes confirmados, idênticos, diferentes e não verificados.
- Guarda a fotografia nominal dos titulares utilizados no histórico e no backup; dados antigos ficam com onze desconhecido, sem eliminar resultados.
- Não avalia posições efetivamente desempenhadas, minutos, substituições durante o jogo nem causalidade dos resultados.
- Mantém o mesmo `appId` Android, chave de armazenamento local e mecanismo OTA.

## V1.10.6 — Auditoria de recomendações pré/pós-jogo (12/12/2026)

- Novo cartão **Plano pré-jogo** em Análise: guarda a formação selecionada, os 11 jogadores (ID, nome, posição), os respetivos índices e a data da recomendação.
- Na **Avaliação pós-jogo**, o utilizador pode associar o resultado ao plano previamente guardado, com validação da data.
- Auditoria descritiva: número de planos, resultados associados, coincidência ou diferença da formação utilizada. Não afirma que a recomendação influenciou causalmente o resultado.
- Guarda até 60 planos com atualização local e backup/restauro completo. Preserva históricos 1.10.5 e anteriores sem alteração do identificador Android nem da chave de armazenamento.
- Não sincroniza táticas ou resultados com o TM, nem recalibra automaticamente pesos com uma amostra pequena.

## V1.10.5 — Comparação contextual de resultados (12/12/2026)

- Acrescenta classificação **manual e subjetiva da força do adversário** (mais forte, força semelhante, mais fraco, desconhecido), editável no histórico.
- Filtra os resultados das formações pelo local e pela classificação do adversário, sem misturar subconjuntos.
- Exibe diferença histórica de pontos por jogo entre duas formações com pelo menos cinco jogos em cada subconjunto escolhido; não afirma causalidade nem previsão de vitórias.
- Aceita formações históricas digitadas livremente, mesmo que não estejam entre as formações atuais.
- Mantém compatibilidade com os backups 1.10.4 e anteriores: classificações ausentes ficam como «Por classificar».
- Conserva a chave de armazenamento `rjp_tm_tactics_v1` e o mesmo `appId` Android. Os pesos do motor tático **não foram alterados**.

## V1.10.4 — Registo e avaliação de jogos reais (12/12/2026)

- Novo acesso **Análise → Avaliação pós-jogo**, sem acrescentar botões à barra inferior já preenchida.
- Registo manual: data, adversário, formação efetivamente utilizada, local, golos marcados/sofridos e notas.
- Histórico local até 100 jogos; permite apagar um registo e inclui-o no backup completo, preservando o esquema de dados existente.
- Estatísticas por formação e globais: V/E/D, pontos/jogo, golos e diferença de golos. Amostras inferiores a cinco jogos identificadas como insuficientes para análise robusta.
- Esta é **análise descritiva**, não uma calibração comprovada do motor do TM nem prova de qual formação causa mais vitórias. Não importamos resultados automaticamente e **não alteramos pesos de atributos** com base numa amostra pequena.
- Identificador da aplicação inalterado; armazenamento local preservado para permitir atualização OTA.

## V1.9.0 — Mercado e investimento

Novo separador **Mercado** para registar até 100 jogadores observados na lista de transferências, comparar a aptidão por posição, simular reconversões sem presumir alteração da posição favorita no TM e calcular custos de compra, salários, despesas, comissões, ponto de equilíbrio, lucro líquido e ROI em cenários pessimista / provável / otimista. Os cenários de venda são introduzidos pelo utilizador, não são preços recolhidos ou previstos automaticamente. O backup completo inclui as oportunidades.

# RJP TM Tactics V1.8.0 — Evolução de estrelas

**Versão atual:** 1.8.0 · Android + WebApp · português de Portugal.

## O que mudou na V1.8

- **Treino + → Evolução ★:** acompanhamento da classificação geral de meia em meia estrela (indicador de comunidade calculado a partir do REC, não classificação oficial).
- **Atributos com estrelas:** destaca progressão dos atributos até 19 (prata) e 20 (ouro), incluindo os prioritários para a posição mais adequada do jogador.
- **Histórico por jogador:** guarda observações datadas do REC, ASI e atributos visíveis (máximo de 52 por jogador), manualmente ou após importar novo plantel.
- **Previsão condicionada:** só propõe intervalos em semanas depois de duas leituras em datas com pelo menos 7 dias de diferença e evolução positiva; indica que a confiança é limitada/baixa. Não consegue prever progresso interno invisível nem garante prazos.
- **Backup completo:** exporta e restaura plantel, formações, observações do adversário e histórico de evolução antes de desinstalar a APK.
- **Workflow simplificado:** aceita chave de assinatura persistente válida; sem ela, permite APK debug temporária (poderá exigir reinstalação e perder dados locais se não fizeres backup).

### Como compilar no GitHub

Carrega o **conteúdo** do ZIP na raiz de `ruijpedro/RJP-TM-Tactics` (incluindo `.github`), faz commit e executa **Actions → Compilar APK Android - RJP TM Tactics → Run workflow**. Após sucesso, obtém a APK em **Artifacts**. Não precisas de compilar versões intermédias.

**Testes realizados neste ambiente:** 55/55 testes Node aprovados e sintaxe dos ficheiros verificada. **Compilação final da APK não confirmada neste ambiente:** as dependências npm não estavam disponíveis no cache local; o GitHub Actions terá de realizar essa validação.

---

## Histórico e funcionalidades anteriores

# RJP TM Tactics V1.7 — Previsão do adversário

O novo módulo permite: abrir o **clube adversário** no navegador TM integrado, tocar **Plantel rival** (captura experimental de `players_ar` se a página publicar essa lista), confirmar o clube, ou importar um JSON/array de jogadores com os mesmos campos da importação habitual. A APP mantém este plantel separado do teu.

No separador **Adversário**, os registos de jogos têm agora um campo facultativo de **titulares observados** (um nome por linha), usado para estimar frequência e distinguir a melhor equipa técnica da provável escolha do treinador. Com 11 jogadores adversários cujos atributos estejam disponíveis, compara formações, projeta um onze e sinaliza eventuais fragilidades. Sem dados suficientes indica que não é possível fazer a previsão; não inventa atributos ou jogadores.

**Importante:** a estrutura de dados do TM pode não expor `players_ar` na página de outros clubes. A importação automática é experimental e pode falhar. A alternativa é um JSON exportado ou transcrito a partir de informação acessível. O motor é heurístico e não é uma previsão certa do onze futuro. A recolha exige um toque e não são utilizados dados privados, passwords ou cookies do Edge.

**Compilação:** substitui o repositório pelo conteúdo do ZIP e executa o workflow no GitHub. Mantém o segredo de assinatura persistente para atualizar sobre a versão anterior. A compilação Android final depende do GitHub Actions e ainda não foi testada num dispositivo real.

## Novidade V1.7 — Calendário e Preview do TM

- Na **APK**, abrir o TM integrado (botão no separador **Adversário**), navegar para **Calendário → próximo jogo → Preview** e tocar em **«Ler antevisão»** na barra interna. A captura é local e feita **apenas após um toque**; o utilizador confirma adversário, data e local antes de guardar.
- A APP tenta identificar os dois clubes a partir do texto do confronto, cruzando com o nome do teu clube. Caso o TM mude os textos ou o calendário contenha vários jogos, o nome fica em branco e o utilizador preenche manualmente.
- Na WebApp podes **colar o texto do Preview**; o navegador não tem acesso à sessão aberta no Edge.
- **Importante:** o preview por si só não permite deduzir automaticamente táticas e resultados anteriores. O motor V1.5 continua a requerer dados observados dos jogos passados para a sua análise tática.
- A importação não guarda cookies nem palavras-passe e não faz alterações na conta TM; o texto não é enviado para servidores externos pela RJP.
- Captura/teste do layout real do Preview no TM Android **por validar no dispositivo**.

## Novidades V1.7.0 — Observador de Adversários

- **Novo separador Adversário**: introdução dos resultados, formações, estilos, mentalidades, direção do ataque e observações dos jogos anteriores; guarda tudo localmente.
- **Relatório do próximo jogo** com tendências fundamentadas nos jogos registados, nível de confiança, sugestões de formação, Plano A / Plano B e acesso ao onze proposto.
- **Compara com o teu 3-2-3-1-1**: a aplicação só recomenda troca se houver vantagem indicativa de pelo menos 3 pontos com pelo menos três jogos registados. Mantém o limite configurado de estrangeiros.
- **Importação/exportação de observações JSON**, até 15 jogos. Não recolhe automaticamente dados privados de adversários nem executa alterações no Trophy Manager.
- **Salto direto da V1.3.0 para a V1.7.0**: a V1.4 não é necessária. O mesmo identificador e a mesma chave de assinatura permitem atualizar sem desinstalar; se a V1.3 instalada usou outra chave debug, poderá ser necessária uma última reinstalação depois de exportar dados.
- **Validação**: 36 testes Node passaram. Compilação real da APK por confirmar no GitHub Actions (não foi possível instalar dependências npm neste ambiente).


- **Limite de cinco estrangeiros**, configurável; otimização do onze e proposta de até cinco suplentes para uma convocatória de 16. A classificação é lida de `players_ar.country` e `SESSION.country` quando disponíveis; sem país, o resultado é sinalizado como provisório.
- Identificação do país e do estatuto de estrangeiro no editor e no plantel. Continua a ser apenas análise, sem alterar a conta TM.
- **Assinatura opcional para testar**: o GitHub Actions compila sem chave persistente, gerando uma APK debug. Para instalar futuras versões por cima da anterior, configura a mesma chave persistente (consulta [ASSINATURA_E_ATUALIZACOES.md](ASSINATURA_E_ATUALIZACOES.md)).
- **Importante**: a primeira troca de chave desde uma versão antiga sem assinatura persistente pode exigir **uma última desinstalação**. Exporta o plantel e as táticas antes. Instalar APK por cima ≠ atualização silenciosa.

# RJP TM Tactics — V1.7.0 (Portugal)

Aplicação independente **Trophy Manager** para Android (APK construída pelo GitHub Actions) e WebApp/PWA. Projeto desenvolvido para utilização no telemóvel, sem extensões do Chrome ou Edge.

## Correção de compilação V1.1.1

O GitHub Actions falhava em `android-actions/setup-android@v3`: esse action tentava instalar o pacote SDK legado `tools`, que deixou de estar disponível. O workflow utiliza agora `android-actions/setup-android@v4` e solicita apenas `platform-tools`; SDK 35 e build-tools 35 são instalados a seguir.

O `versionCode` da APK é construído a partir da versão semântica e do número da execução, para preservar atualizações quando a assinatura é idêntica. A mudança de versão não elimina a necessidade de reutilizar a mesma chave de assinatura.

**Novidade V1.1:** comparação de dois jogadores por posição, ranking técnico e propostas de mudança de posição apenas informativas. Nenhum dado ou tática é alterado automaticamente no TM.

## Já implementado

- **Onze ideal**: avalia as competências por posição e encontra a melhor combinação de 11 jogadores *sem os repetir*, usando atribuição global otimizada (algoritmo húngaro).
- **Onze formações de origem + táticas livres**: 3-2-3-1-1, 4-3-3, 4-2-3-1, 4-4-2, 4-1-4-1, 4-3-1-2, 4-4-1-1, 3-5-2, 3-4-3, 5-3-2 e 4-2-2-2.
- **Aptidão posicional**: distingue posição favorita e mudanças de corredor/setor; considera rotina, condição (se fornecida), lesões, suspensão e exclusão.
- **Rankings por posição**, alternativas para o onze, pontos a melhorar, cartas simples com atributos.
- **Recomendação de estilo de jogo**: alas, passe curto, direto, remate exterior e transições, usando indicadores heurísticos e explicações.
- **Importação na APK**: abre `trophymanager.com` num WebView próprio, permite iniciar sessão na conta do jogador e tocar **Importar** na página **Plantel → Jogadores**; tenta ler `players_ar` carregado pelo próprio TM. Não necessita Tampermonkey, nem de licença do Tactics Pro. A integração com a interface real do TM requer validação no teu dispositivo.
- Importação manual de **JSON ou CSV**; editor de jogadores; exportação do plantel; guarda local e funcionamento PWA offline após primeiro carregamento.
- Interface PT-PT, ícone RJP TM personalizado e código completo no ZIP.

## O que esta versão ainda NÃO faz

- Não altera automaticamente o onze no site do TM; as sugestões são para aplicares manualmente.
- Não obtém sessão/login do Edge (o WebView usa cookies próprios); o primeiro login é feito pelo utilizador no domínio oficial.
- Não faz scraping de adversários, mercado ou scout nem pedidos automáticos aos servidores do TM; o módulo Adversário usa dados que introduzes ou importas.
- Não replica cálculos internos nem os R5/R6/REC oficiais; os pesos foram concebidos como um **índice RJP heurístico (0–100)**, e os resultados não devem ser tomados como previsão garantida.
- A compilação APK não foi testada num dispositivo Android real neste ambiente; o workflow está preparado para gerar um **APK debug** em GitHub Actions.

## Instalar WebApp (mais rápido)

A WebApp é produzida pelo `npm run build` a partir de `src/` e publicada automaticamente no GitHub Pages. Publica o repositório no GitHub e escolhe **Settings → Pages → Build and deployment → Source: GitHub Actions**. O workflow `Publicar RJP TM Tactics no GitHub Pages` recompila a WebApp em cada alteração relevante. Depois abre o endereço HTTPS do Pages no Android (Edge ou Chrome) e escolhe «Adicionar ao ecrã inicial».

Na WebApp, por razões de segurança dos navegadores, a importação tem de ser por ficheiro JSON/CSV ou inserção manual. A WebApp não consegue ler os cookies, o conteúdo da sessão nem as páginas protegidas abertas no Edge.

## Gerar APK Android no GitHub (sem Android Studio)

1. Cria um repositório no GitHub, por exemplo `RJP_TM_Tactics`.
2. Descompacta **os ficheiros da raiz** deste ZIP na raiz do repositório e faz o commit. A pasta `.github/workflows/` deve ficar exatamente na raiz (e não dentro de outra pasta).
3. Vai a **Actions → Compilar APK Android - RJP TM Tactics → Run workflow** (ou faz um `push` para `main`).
4. O fluxo instala Node 22, Java 21 e o Android SDK; testa o motor tático; compila a WebApp; gera o projeto Android Capacitor, instala o plugin nativo RJP e o ícone personalizado, compila o APK debug e publica-o em **Artifacts**. O `versionCode` utiliza a versão da app e o número da execução, aumentando nas versões posteriores.
5. Descarrega o artefacto `RJP-TM-Tactics-APK-chave-temporaria` (ou `RJP-TM-Tactics-APK-assinatura-persistente`, se tiveres chave válida), extrai `app-debug.apk` e instala no Android (autoriza a instalação de ficheiros desse tipo se necessário).

**Nota:** o APK debug está assinado com a chave debug da própria compilação. Para uma atualização sobre a APK já instalada, é necessário que **ambas** sejam assinadas com a **mesma chave** e conservem o mesmo `appId` (`pt.rjp.tmtactics`). O Android não instala uma atualização assinada com outra chave por cima da anterior. Para distribuição estável, configura futuramente uma assinatura de lançamento (*release*) persistente no GitHub Secrets/Actions.

## Atualizar a APK sem desinstalar (assinatura permanente)

O Android **só permite atualizar a aplicação sem a desinstalar** quando o `appId` e a chave de assinatura se mantêm. Este projeto conserva o `appId` `pt.rjp.tmtactics` e incrementa o `versionCode` no workflow, mas uma assinatura debug nova é normalmente gerada em cada máquina/runner do GitHub.

**Opcional, para atualizar sem desinstalar:** configura uma chave debug persistente num computador com Java:

```bash
mkdir -p ~/.android
keytool -genkeypair -v -keystore ~/.android/debug.keystore -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -storepass android -keypass android -dname "CN=Android Debug,O=Android,C=US"
base64 -w0 ~/.android/debug.keystore
```

O comando `base64 -w0` é para Linux. Em Windows podes usar PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\CAMINHO\debug.keystore"))`. Guarda a saída com cuidado.

No repositório GitHub, vai a **Settings → Secrets and variables → Actions → New repository secret**. Nome: `RJP_ANDROID_DEBUG_KEYSTORE_BASE64`. Valor: todo o conteúdo base64 da chave. Quando a chave é válida, o workflow reutiliza-a. Se estiver ausente ou for inválida, compila uma APK de teste com nova assinatura. **Nunca publiques a chave no repositório**. Conserva uma cópia privada: perder a chave impede atualizar a aplicação já instalada com outra assinatura.

Caso não configures este segredo, a compilação continua com uma assinatura debug temporária. A nova APK poderá exigir desinstalar a anterior, apagando os dados locais. Para publicação na Play Store, utiliza um processo de assinatura *release* separado.

## Desenvolvimento local

```bash
npm install
npm test
npm run dev
npm run build
npx cap add android
node scripts/prepare-android.mjs
npx cap sync android
npx cap open android
```

Após alterações do WebApp, volta a executar `npm run build` e `npx cap sync android`. O projeto Android é gerado localmente ou pelo workflow; por isso **não está incluída uma pasta `android/` pré-gerada** no ZIP.

## Como importar diretamente do TM na APK

1. Abre `RJP TM Tactics` e vai ao separador **Importar**.
2. Toca **Abrir Trophy Manager na APP**.
3. Inicia sessão **no site oficial** dentro do navegador integrado (não na nossa interface).
4. Navega para **Plantel → Jogadores** e aguarda pela lista.
5. Toca **✓ Importar** no topo do navegador. A aplicação recolhe só o conjunto `players_ar` exposto nessa página.
6. Regressas à análise com os jogadores importados para armazenamento **local** no telemóvel.

Se a versão móvel não disponibilizar a estrutura `players_ar`, a aplicação informa que não conseguiu importar. Podes então usar JSON, CSV ou edição manual. **Não existem rotinas para contornar autenticação nem proteção do TM.**

## Estrutura de dados JSON aceite

```json
{
  "players": [
    {"id":"101","name":"Exemplo TM","fp":"M C","age":25,"routine":21,"condition":96,
     "str":12,"sta":12,"pac":13,"mar":8,"tac":10,"wor":16,"pos":14,"pas":17,
     "cro":8,"tec":18,"hea":10,"fin":11,"lon":13,"set":10}
  ]
}
```

A estrutura `players_ar` com campos `id`, `name`, `fp`, `asi`, `rec`, `routine` e skills numéricas também é reconhecida. O CSV precisa de cabeçalho e é separado por vírgula. Guarda-redes usam `han, one, ref, ari, jum, com, kic, thr` em vez da lista de atributos dos jogadores de campo.

## Limitações e critérios do motor

- Os **valores 0–100** são índices próprios de adequação; quanto maior, melhor para o modelo, **não** percentagem de probabilidade de vitória.
- Pesos posicionais aproximados, inspirados na discussão pública sobre atributos-chave do jogo. As regras internas não são disponibilizadas pelo TM.
- Os fatores de adaptação posicional e o impacto da condição são também estimativas.
- O algoritmo escolhe a melhor combinação para **cada formação** e ordena as formações pelo índice médio do onze. Não prevê comportamentos detalhados do motor do jogo, química, adversário ou instruções específicas.
- Estes resultados devem ser comparados com os teus próprios relatórios de jogo e refinados conforme a experiência real.

## Privacidade e direitos

- A App não pede, recebe nem armazena a palavra-passe do TM em código próprio. O login ocorre na página HTTPS do Trophy Manager; o Android WebView guarda as suas próprias cookies.
- O plantel é processado localmente. Não existe backend nem partilha automática na nuvem.
- O projeto é **independente e não afiliado ao Trophy Manager**, nem ao autor de Tactics Pro/Saber Nasr. Não reutiliza nem contorna o carregador/licenças do Tactics Pro.
- Fontes de estudo: [TM Compare Players R6 (MIT)](https://greasyfork.org/en/scripts/515818-tm-compare-players-r6) e [TM Position Analysis & Ranking](https://greasyfork.org/en/scripts/591412-trophy-manager-player-position-analysis-ranking), usadas como referência pública, **sem copiar os motores/código**. Os coeficientes da aplicação são próprios.

## Testes

`npm test` executa testes de posições, cálculo global do onze, seleção por formação, indisponibilidades e importador CSV/JSON.


## V1.2.0 — Táticas livres e personalizadas

- Novo separador **Táticas**: criar, editar, guardar, apagar e importar/exportar até 30 táticas.
- Exemplo pronto **3-2-3-1-1**: GR + 3 DC + 2 DMC + 3 MC + 1 OMC + 1 F.
- Editor por posição para os 10 jogadores de campo, sem restringir formações a uma lista fixa.
- As táticas guardadas entram na análise global, no melhor onze e na comparação automática; o plantel não é alterado.
- As táticas são preservadas quando se importa um novo plantel. O backup de táticas é independente do plantel.
- Os cálculos são heurísticos; a disposição deverá ser confirmada no Trophy Manager.

## V1.3.0 — Treino individual e recrutamento (10 de outubro de 2026)

Nesta versão, a app mantém as táticas livres da V1.2, incluindo o **3-2-3-1-1**, e adiciona o novo separador **Treino +**, com dois modos:

**Treino por jogador:** escolhe um jogador e, por defeito, a sua melhor posição **estimada e compatível** com as suas posições favoritas (podes escolher manualmente outra função). O programa cruza os atributos reais 1–20 com as ponderações por posição e uma meta indicativa à escolha: Base 12, Competitivo 15, Elevado 18. Ordena até cinco carências prioritárias, mostra valores atuais, metas, importância relativa, áreas de treino relacionadas, atributos sem dados e aviso de idade/desenvolvimento. Atributos ausentes/zero são tratados como *não fornecidos*, nunca como uma capacidade zero a corrigir. O treino não é aplicado automaticamente no TM.

**Perfil de contratação:** para cada posição, incluindo central (DC), trinco (DMC), médio-centro (MC), médio ofensivo (OMC) e avançado (F), apresenta atributos indispensáveis, secundários, mínimos orientativos, checklist de compra e os três melhores jogadores que já tens nessa posição. Não pesquisa o mercado, não calcula preços reais nem compra jogadores automaticamente.

Os perfis são **heurísticas RJP independentes**, elaboradas a partir dos atributos e papéis públicos no TM. Metas 12/15/18 são filtros arbitrários de análise para comparação, não escalões ou requisitos oficiais. A evolução real depende de treinador, fase de desenvolvimento, potencial, instalações e aleatoriedade; não se promete crescimento de skills. Fontes públicas consultadas: [Trophy Manager – Player Positions & Most important skills](https://tm2016.wixsite.com/home/single-post/2016/03/13/player-positions-most-important-skills) e [How To Develop Your Young Stars](https://tmireland.wordpress.com/2011/01/14/how-to-develop-your-young-stars/), guias históricos não necessariamente atualizados ao motor de 2026.

**Compatibilidade:** mantém `appId` `pt.rjp.tmtactics` e armazenamento local `rjp_tm_tactics_v1` para preservar jogadores e táticas importadas nas atualizações, desde que a APK seja assinada com a mesma chave. A versão atual é V1.7.0, com workflow `android-actions/setup-android@v4`.

**Validação:** `npm test` inclui 36 testes (importação, táticas personalizadas, análise, treino, défices, ausência de dados, níveis de referência, mercado e workflow). Esta embalagem ainda não demonstra uma compilação APK local real: o npm não respondeu dentro do limite do ambiente, pelo que é necessário validar no GitHub Actions.
