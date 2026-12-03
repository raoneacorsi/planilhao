# Planilhão v1.0

Controle patrimonial pessoal, em português. HTML, CSS e JavaScript puro, sem cadastro, servidor de aplicação ou bibliotecas externas. Não contém dados reais.

## Executar no VS Code
1. Extraia o ZIP e abra a pasta extraída no VS Code.
2. Instale a extensão Live Server se necessário.
3. Clique com o botão direito em index.html e escolha Open with Live Server.
4. Use sempre o mesmo endereço e porta: IndexedDB é isolado por origem. Não abra por file://.
5. Em Backup, carregue exemplos fictícios se desejar. Atenção: substitui os dados atuais.

## Uso
- Fontes: cadastre pessoas e contas/investimentos/bens. Desmarque Contabilizar para retirar a fonte de todos os totais, inclusive históricos. Arquivar mantém os registros; excluir apaga o histórico mediante confirmação. Para mudar a moeda de uma fonte com histórico, crie outra.
- Planilha: selecione ano e pessoa, clique no mês desejado para editar. Vazio remove a observação; zero é válido. Totais somam apenas saldos registrados, sem carregar automaticamente o mês anterior.
- Atualizar: escolha competência, copie registros anteriores quando necessário e edite saldos. Para ativos internacionais, a cotação é BRL por unidade da moeda (multiplique, não divida). As cotações de cada observação permanecem armazenadas.
- Resumo: gráfico nominal e real (base no primeiro mês observado), distribuição e totais. Crescimento de patrimônio não é rentabilidade: inclui aportes e retiradas. Meses incompletos podem distorcer os resultados.
- Inflação: consulta SGS série 433 do BCB, últimos 120 índices. Atualização automática diária ao abrir, e botão manual. O acumulado de 12 meses usa capitalização composta e exige 12 meses consecutivos. Índices mensais manuais prevalecem sobre a API; taxa manual anual substitui a hipótese do simulador, não o histórico.
- Simulador: patrimônio futuro, tempo de meta, aporte, renda mensal, taxa necessária e retiradas. Capital inicial pode vir do patrimônio geral. Aportes no fim do mês, taxa anual efetiva, IR aproximado sobre juros positivos mensais, retiradas reais constantes até consumir capital. Meta e aportes nominais, valores futuros reais deflacionados. A taxa necessária é líquida; não é recomendação financeira. Salve e reabra cenários.
- Backup: exporte JSON ou XLSX e importe para substituir integralmente o estado após confirmação. Não são backups criptografados. Guarde em local seguro.

## XLSX próprio
O arquivo é OOXML genuíno, com abas Pessoas, Fontes, Saldos, IPCA, Config, Cenarios e Historico. As primeiras seis são autoritativas; Historico é uma visão para consulta. Para editar no Excel, mantenha cabeçalhos, IDs, colunas, competência AAAA-MM como texto, números e formato XLSX. Não use fórmulas nas abas de dados. Importador aceita ZIP armazenado ou DEFLATE nos navegadores compatíveis. Não importa arbitrariamente planilhas de outros layouts; a compatibilidade com a planilha original fica para v2. A aba de histórico exporta números, não fórmulas. Não use XLS antigo.

## Offline e privacidade
Após a primeira abertura bem-sucedida em localhost ou HTTPS, o service worker armazena arquivos do aplicativo. IndexedDB guarda dados locais. Limpar dados do navegador, mudar perfil/origem ou usar modo privado pode apagar/isolar o histórico. Não há sincronização nem bloqueio de edição simultânea entre abas: use uma aba por vez. Não há autenticação ou criptografia própria. Apenas moeda/data e requisição pública de inflação saem do dispositivo; saldos nunca são enviados.
Câmbio: Frankfurter v1, https://frankfurter.dev/v1/ (taxas de referência de dias úteis, não intradiárias; moedas suportadas pelo provedor). IPCA: https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/120?formato=json. APIs podem falhar por rede, CORS ou indisponibilidade; use entrada manual. A cotação histórica automática usa o fim da competência, não a data exata de um extrato.

## Testes
Com Node.js instalado: `npm test` (sem dependências). Testes financeiros: juros, aportes, prazo, inflação, retirada, renda, taxa, exclusão e validação.
Teste navegador opcional: execute `npm install --no-save playwright`, `npx playwright install chromium`, inicie servidor na porta 8765 (por exemplo `python -m http.server 8765`) e execute `node browser.cjs`. O script cria um arquivo XLSX de teste.
Validação nesta entrega: 12 testes financeiros aprovados; sintaxe JS verificada; XLSX gerado lido com openpyxl, incluindo totais. O Chromium deste ambiente não tinha binário funcional, portanto o E2E, funcionamento offline no navegador e importação interativa ainda precisam ser executados localmente. APIs externas não foram testadas ao vivo devido à restrição de rede.

## Organização
- index.html: estrutura
- style.css: interface responsiva
- app.js: telas, eventos e fluxos
- calc.js: funções financeiras puras
- storage.js: IndexedDB
- api.js: serviços externos
- data.js: formato e validação de backups
- xlsx.js: leitura/escrita OOXML
- sw.js: cache offline
- calc.test.js e browser.cjs: testes unitários e roteiro automatizado de navegador

## Escopo futuro
Google Sheets, compartilhamento e importação específica do Excel original não fazem parte da v1.0. Sem Firebase ou autenticação.

## GitHub Pages
Extraia o ZIP e envie todos os arquivos diretamente à raiz do repositório (sem uma pasta intermediária). Em Settings > Pages, selecione Deploy from a branch, main, / (root). Não envie backups pessoais ao repositório.

## Exportação modelo Excel (v1.0.1)
Em Backup > Planilha modelo Excel, exporte um relatório inspirado no Modelo.xlsx: NOME, INVEST, competências em colunas, cotações no topo, pessoas agrupadas, subtotais e total geral por fórmulas. Bens excluídos continuam visíveis, mas não entram nas fórmulas. Valores em BRL. Como o app guarda competência mensal, cabeçalhos usam mês/ano, não dias específicos. Cotações divergentes no mesmo mês aparecem como Variável. O relatório não é backup nem importador; use Planilha XLSX (backup) para restaurar. A linha de aportes da planilha original não é exportada porque esta versão não registra aportes reais. 

## v1.0.2 — Importação do modelo original
Em Dados e backup, selecione Modelo.xlsx e confirme a substituição. Exporte um backup antes. Saldos são importados em BRL, sem reconversão; dias são reduzidos à competência mensal. A cotação histórica e a linha de economia mensal são preservadas nos backups e no relatório, mas não têm edição própria. A inclusão nos totais usa a primeira fórmula SUM com intervalo de cada pessoa; confira bens excluídos, pois o aplicativo usa uma regra global. A planilha original contém fórmulas diferentes em alguns meses. Não publique o arquivo patrimonial no GitHub. Testes de navegador continuam pendentes.

## v1.0.3
Visual de planilha com colunas fixas e uniformes, células sem moldura, números alinhados à direita, adaptação móvel e manifesto PWA. Aba Nuvem opcional; veja GOOGLE-SHEETS.md para implantação e segurança. A nuvem não é habilitada automaticamente. Mantém formato IndexedDB anterior e importação dinâmica do modelo.
Testes realizados: 18 testes Node (12 financeiros, importação de modelo sintético, PBKDF2/AES-GCM, mock de sincronização do cliente, autenticação/controle de revisão/revogação e limite de tentativas), validação com dados extraídos de Modelo.xlsx e abertura das duas exportações em leitor independente. Teste Playwright das seis resoluções está no browser.cjs, porém execução bloqueada pelo Chromium ausente. Apps Script real, CORS, iOS/Android, service worker e sincronização integrada ainda não validados ao vivo. Faça testes com dados fictícios antes de migrar.

## v1.0.4
- Atualize todos os aparelhos antes de editar dados em moeda mista. A v1.0.4 lê dados/backup da v1.0.3 sem exigir migração do servidor. Versões anteriores não entendem os campos novos; não use versões antigas para editar após a atualização. Não há alteração no Code.gs, nas chaves, no IndexedDB ou no formato criptográfico.
- Fontes > Editar: selecione nova moeda e competência. Saldos existentes mantêm moeda/valor/cotação; novos saldos seguem a programação. Para substituir explicitamente um saldo existente por novo lançamento na moeda programada, abra a célula e escolha Registrar novo saldo. Não há reconversão automática. Copiar mês anterior não copia entre moedas diferentes.
- O backup XLSX completo contém histórico de moedas e moeda por saldo. JSON também preserva. Relatório modelo continua exibindo BRL.
- IPCA: tenta BCB/SGS 433, depois IBGE/SIDRA 1737 (variação mensal, Brasil); valida 12 meses consecutivos, mantém manual e cache anterior se falhar. Última atualização indicada na aba.
- Simulador com 6 modalidades, campos adaptados, valores compartilhados entre modalidades e resultados automáticos. A taxa necessária é líquida; campos irrelevantes não interferem na validação.
- Logo aprovado usado no cabeçalho, favicon e ícones PWA. Botão Instalar app usa convite nativo quando oferecido, ou instruções Android/iOS. Atualize pelo mesmo endereço HTTPS.
- 22 testes Node aprovados (incluindo moeda por competência, validação legada e fallback IPCA simulado). APIs ao vivo e instalação PWA em aparelhos reais não validadas. Chromium indisponível neste ambiente; roteiro de navegador permanece incluído. Não altere as propriedades Apps Script.

## v1.0.5
- Planilha reúne os controles de atualização mensal; competência indica o mês afetado pela cópia e busca de cotações (todas as fontes ativas, como antes).
- Linhas alternadas e totais destacados; navegação com seis botões uniformes.
- IPCA manual mostra o acumulado automático quando não existe substituição manual. Salvar manual fixa o valor; Usar automático remove a substituição.
- Nuvem e Backup reunidos; cofre bloqueado continua sem acesso às opções de dados.
- Ícones maskable com fundo verde integral; Android pode exigir reinstalação do atalho (não limpar dados do site).
- Sem alterações no servidor, armazenamento ou formato de dados. Exporte backup antes de atualizar.
- 22 testes Node aprovados; roteiro Playwright atualizado, não executado por falta do pacote Playwright. Teste Android real pendente.
