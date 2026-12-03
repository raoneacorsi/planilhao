# Planilhão v1.0.3 — ativação da nuvem privada

Não é necessário Firebase. O GitHub continua hospedando apenas o código. A planilha Google guarda revisões de um cofre criptografado; ela não é uma planilha de valores legíveis. A configuração é individual por família.

## Antes de começar
- No Planilhão antigo, exporte um backup JSON e guarde-o fora do repositório.
- Feche todas as abas do Planilhão antigo. Publique os arquivos desta versão na raiz do GitHub e use Ctrl+F5. Confira v1.0.3.
- Não envie dados, senhas, propriedades privadas ou backups ao GitHub.
- Use uma senha exclusiva, aleatória e longa (idealmente 24+ caracteres gerados por gerenciador de senhas, mínimo 16). Não reutilize senha do Google.
- Guarde a senha em um gerenciador de senhas. Não existe recuperação da chave de criptografia: perder a senha e as sessões significa perder acesso aos dados criptografados. Guarde backups independentes.

## Configurar o Google (uma única vez)
1. Em https://sheets.google.com, crie uma planilha NOVA, vazia, chamada Planilhão Cofre. Em Compartilhar, mantenha acesso geral Restrito. Não compartilhe a planilha com terceiros; sua esposa usa o aplicativo.
2. Copie o identificador entre /d/ e /edit no endereço da planilha.
3. Na planilha, Extensões > Apps Script. Apague o código inicial e cole todo o conteúdo do arquivo Code.gs. Salve.
4. No Planilhão publicado, abra Nuvem > Configuração inicial do proprietário. Digite a senha exclusiva e clique Gerar propriedades. Isso calcula SALT e AUTH_HASH localmente; não envia a senha a ninguém.
5. No editor Apps Script, Configurações do projeto > Propriedades do script, adicione exatamente três propriedades:
   - SHEET_ID: o identificador da planilha
   - SALT: valor gerado pelo Planilhão (64 caracteres)
   - AUTH_HASH: valor gerado pelo Planilhão (64 caracteres)
   Não modifique SALT depois que existirem dados. Não coloque essas propriedades no código público.
6. No Apps Script, Implantar > Nova implantação > tipo Aplicativo da Web. Executar como: Eu. Quem tem acesso: Qualquer pessoa (inclusive sem login Google). Autorize as permissões solicitadas na SUA conta. Copie a URL terminada em /exec.
   IMPORTANTE: a URL do serviço é pública, mas todos os métodos que leem ou escrevem dados exigem uma sessão autenticada. Apenas info (salt público) e uma resposta de health check são públicos; a planilha em si permanece privada. O endpoint executa como proprietário, por isso não use o script para outros fins. Não compartilhe a edição do script.
7. Na aba Nuvem, informe a URL /exec, a senha e marque Manter conectado se for seu aparelho pessoal. Clique Conectar.
8. Se a planilha estiver vazia, confirme a migração dos dados locais. A cópia antiga em texto legível no IndexedDB é removida atomicamente quando o cofre criptografado local é gravado; a sincronização posterior pode falhar, caso em que o cofre local fica pendente. NÃO descarte seu backup inicial até confirmar “Sincronizado na nuvem”.
9. Na primeira tentativa, use dados fictícios e um script/planilha de teste. Confirme que uma sessão sem senha não lê dados, que a planilha contém apenas revisões e texto criptografado e que outra sessão com a senha recupera os dados.

Referência oficial: https://developers.google.com/apps-script/guides/web?hl=pt-br e https://developers.google.com/apps-script/guides/content

## Celular e esposa
Abra o mesmo endereço do GitHub, entre em Nuvem, informe a mesma URL /exec e senha. Não é necessário instalar o Apps Script no celular. Marque Manter conectado apenas em aparelhos pessoais. No Android, use a opção de instalar/adicionar à tela inicial do Chrome; no iPhone, Safari > Compartilhar > Adicionar à Tela de Início. Disponibilidade da instalação depende do navegador.

## Sincronização
- Após alteração, gravação local criptografada, seguida de envio automático. Consulta remota a cada 30 segundos quando aberto e ao reconectar; botão Sincronizar agora.
- Sem internet, o cofre já desbloqueado pode continuar funcionando; uma sessão lembrada permite reabertura offline até o prazo local de 30 dias. Não é possível primeiro login offline.
- Conflitos são detectados por revisão sob lock do servidor. Não há merge por célula. Faça backup JSON de sua versão antes de escolher Usar versão da nuvem ou Manter versão deste aparelho. A segunda opção envia a versão local inteira após consentimento; alterações remotas podem ser substituídas. Uma nova revisão concorrente provoca novo conflito.
- Use uma aba por aparelho. Navegadores com Web Locks bloqueiam uma segunda aba do app; versões antigas não cooperam. Não edite manualmente PlanilhaoVault.
- Bloquear remove a chave e o token lembrados deste navegador, sem revogar sessão no servidor. Sair revoga o token atual online. Revogar todas as sessões invalida os tokens atuais; aparelhos offline só descobrem revogação ao reconectar. Em caso de perda de aparelho, a chave lembrada ou uma cópia previamente baixada pode continuar acessível a quem controla aquele aparelho.
- Se esquecer a senha ou perder o acesso, recupere uma exportação independente local e configure um cofre NOVO. Alterar AUTH_HASH/SALT sem um processo de recriptografia não é uma troca de senha suportada. Revogar sessões não altera a chave AES.

## Limitações técnicas / segurança
- PBKDF2-SHA256 600 mil iterações, salt aleatório, duas chaves derivadas separadas; SHA256 da credencial de autenticação no servidor; token aleatório de 256 bits, armazenado no servidor somente como hash e expira em 30 dias. Até 8 falhas de login por janela de 10 min, global (pode ser abusado para bloquear temporariamente o acesso). HTTPS obrigatório. AES-GCM com IV aleatório por snapshot.
- Lembrar sessão grava token e chave AES em localStorage, não a senha. Quem controla seu perfil de navegador, uma extensão maliciosa ou código comprometido do site pode acessar o cofre. Não é proteção contra malware. Modo local sem nuvem continua não criptografado; exportações JSON/XLSX também não são criptografadas.
- Google Sheets registra snapshots criptografados por revisão, sem compactação/limpeza automática; tamanho máximo de snapshot criptografado 1,5 milhão de caracteres; 40 sessões ativas. Cotas Google e capacidade da planilha limitam uso. Histórico remoto é útil para recuperação administrativa, mas não há interface de restauração de revisões nesta versão.
- Apps Script Content Service redireciona respostas; a implementação usa POST text/plain sem cabeçalhos personalizados. A integração real (incluindo CORS) precisa ser testada com a implantação Google. Se CORS, autorização, política de conta ou quotas impedirem a conexão, não use proxies públicos nem desative segurança; mantenha o backup local.
- Não há cadastro público, contas individuais, auditoria independente ou permissão granular. Uma família = um endpoint e uma senha; cada família cria seu próprio script/planilha.
- A senha e os valores reais nunca devem ser compartilhados com quem desenvolve o app.
