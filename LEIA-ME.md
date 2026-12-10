# Teste Groq 1.2.0

Feche o serviço antigo com Ctrl+C. Abra Iniciar-Teste-Groq.cmd e informe a chave Groq. Use a pasta extension deste pacote no Chrome e teste em Só sugerir. Texto vai para Groq sem cache, imagem para Gemini. O painel mostra provedor e tempo. Para voltar ao uso normal, feche o teste e abra Iniciar.cmd.

# Extensão 1.1.12

A verificação reconhece botões na área da resposta e aguarda brevemente a confirmação das palavras após mudanças visuais. Atualize a pasta extension.

# Extensão 1.1.11

A verificação também lê palavras renderizadas como texto dentro de lacunas identificadas. Atualize apenas extension.

# Extensão 1.1.10

A verificação lê as palavras selecionadas em todas as linhas da resposta. Atualize a pasta extension e recarregue no Chrome. O serviço 1.1.7 é compatível.

# Extensão 1.1.9

Atualize a pasta extension e recarregue no Chrome. O serviço 1.1.7 é compatível. Esta versão protege trocas de modo durante a consulta e usa os controles atuais da questão ao preencher.

# Extensão 1.1.8

Atualize apenas a pasta extension e recarregue no Chrome. O serviço 1.1.7 é compatível. A extensão avança para o próximo botão assim que confirma a seleção e verifica a resposta antes do envio.

# Serviço 1.1.7

Atualize server e reinicie Iniciar.cmd. Compatível com a extensão 1.1.6.

# Duo Assistente Gemini 1.1.6

Atualize a pasta extension e recarregue no Chrome. O serviço 1.1.5 é compatível.

# Serviço 1.1.5

Atualize a pasta server e reinicie Iniciar.cmd. O painel da extensão permanece na versão 1.1.4.

# Duo Assistente Gemini 1.1.4

A verificação de lacunas clicáveis confere o enunciado e os botões selecionados. Atualize a pasta extension.

Se o enquadramento mudar durante a captura da mesma questão, a extensão tenta enquadrar e capturar novamente até duas vezes antes de pausar. Atualize a pasta extension.

Quando o Gemini pede uma palavra ausente ou repetida, use **Tentar com tradução completa**. Para atualizar da 1.1.1, substitua apenas a pasta extension.

Ao pausar o automático, o modo fica selecionado. Use **Retomar automático** para continuar. Selecionar **Preencher para conferir** inicia o preenchimento da questão visível. Para atualizar a partir da 1.1.0, basta substituir a pasta extension e recarregar no Chrome.

Use **Modo de uso** para só mostrar uma sugestão, preencher para conferir ou responder e avançar automaticamente. Atividades de pares continuam pedindo confirmação explícita para preenchimento fora do modo automático.

Se o botão Verificar demorar a aparecer, a extensão aguarda. Se esgotar a espera com a resposta ainda válida, **Tentar verificar novamente** permite retomar o envio da mesma questão. Sempre confira a sugestão antes de enviar.

Quando o banco de palavras falhar, **Tentar com tradução completa** faz uma consulta sob demanda, mesmo com a segunda análise desligada. Se a frase couber no banco, o painel a mostra para conferência. **Copiar diagnóstico** copia a etapa, as versões identificadas e o tipo de atividade. O conteúdo do exercício e as credenciais ficam fora do diagnóstico.

## Atualizar no Windows

1. Encerre o serviço antigo com Ctrl+C na janela do terminal.
2. Extraia o ZIP. Copie o conteúdo da pasta `duo-assistente-gemini` para a mesma pasta da instalação anterior e substitua os arquivos. Manter o caminho de `extension` permite que o Chrome use a instalação e as preferências existentes.
3. Abra `Iniciar.cmd` e aguarde a janela com o botão **Copiar código**.
4. Em `chrome://extensions`, clique em **Recarregar** no cartão da extensão e atualize a página da lição com F5.
5. Abra o ícone da extensão. Se o código anterior continuar válido, você verá **Conectado ao serviço local · v1.1.0**. Se for solicitado, copie o código da janela do serviço e clique em **Testar e salvar conexão**.

## Primeira instalação

Instale Python 3.10 ou superior no Windows. Extraia o ZIP para uma pasta permanente, abra `Iniciar.cmd` e informe sua chave do Gemini na janela do serviço. O inicializador prepara as dependências na primeira execução. Nas próximas, reutiliza o ambiente quando a versão instalada corresponde à exigida pelo pacote.

No Chrome 116 ou superior, abra `chrome://extensions`, ative **Modo do desenvolvedor**, clique em **Carregar sem compactação** e escolha a subpasta `extension` que contém `manifest.json`. Cole o código de conexão no pop-up da extensão e mantenha a janela do serviço aberta durante o uso.

## Usar durante a lição

- **Mostrar resposta** apresenta a sugestão. **Preencher sem enviar** permite conferir antes de clicar em Verificar. Em atividades de pares, cada clique pode confirmar um par no próprio Duolingo.
- Em exercícios com duas a doze lacunas digitadas, o painel mostra os trechos numerados na ordem dos campos. O preenchimento exige uma resposta para cada lacuna e campos vazios e editáveis. A posição dos campos precisa estar identificável no enunciado.
- **Parar** libera o painel durante uma consulta. Uma análise já recebida pelo serviço ou pelo Google pode terminar e consumir cota. Se houver uma consulta anterior em andamento, aguarde sua conclusão antes de tentar outra.
- Em **Configurações de atividades**, **Economizar consultas** desmarca a revisão de traduções, a segunda análise, as novas tentativas e a prioridade de precisão. Clique em **Salvar configurações** para aplicar.
- Para atividades com imagem, abra o ícone da extensão na aba do Duolingo e teste a captura. Durante a consulta, mantenha a atividade visível. A extensão confere a aba, a questão e o enquadramento antes de encaminhar o recorte.

## Resolver problemas

| Situação | O que fazer |
|---|---|
| Serviço local indisponível | Abra `Iniciar.cmd` da pasta extraída e confira a mensagem no terminal. |
| Código recusado | Clique em **Copiar código** na janela do serviço em execução e teste novamente pelo ícone. |
| Serviço incompatível ou versão antiga | Encerre o serviço antigo, abra o novo inicializador e recarregue a extensão. |
| A atividade mudou durante o preenchimento | Confira os campos antes de enviar. Remova uma resposta parcial para pedir outra sugestão. |
| Cota esgotada | Confira a cota do projeto associado à chave. O teste de conexão usa apenas o serviço local. |

A chave pode ser alterada com `Configurar-chave.cmd`. A opção de lembrar a chave e o código persistente usam o Gerenciador de Credenciais do Windows. O serviço atende em `127.0.0.1:8765`. As sugestões podem conter erros. Escuta, avaliação de fala e pares com áudio ainda dependem de interação manual ou das opções de pulo.

<details>
<summary>Documentação histórica até a versão 0.8.0</summary>

# Duo Assistente Gemini — 0.8.0

## Atualizar

1. Feche o terminal do serviço antigo e extraia o pacote inteiro.
2. Substitua as pastas extension e server e os inicializadores. A extensão agora também precisa de dom.js, capture.js e retry.js; não copie apenas content.js.
3. Abra Iniciar.cmd desta pasta, informe a chave na janela de senha e salve o novo código de conexão na extensão.
4. Recarregue a extensão em chrome://extensions e atualize o Duolingo com F5. Confira v0.8.0 no painel.

Primeira instalação: Carregar sem compactação deve apontar para extension, que contém manifest.json. O serviço precisa ser atualizado para aceitar a leitura estruturada; uma mensagem específica avisa se o serviço antigo ainda estiver aberto.

## Leitura do DOM

O novo leitor separa instruction (enunciado), prompt (fala/texto) e context (restante da atividade sem as alternativas e os controles). Ele usa os elementos reais hint-token e challenge-judge-text encontrados no HTML enviado pelo usuário, sem depender dos nomes de classes ofuscados. Reconstrói palavras montadas com letras em spans e evita juntar atalhos numéricos às alternativas. A leitura não executa scripts da página nem procura gabaritos em estado interno.

No painel, Última leitura enviada permite conferir o texto, as opções e se foi solicitada captura. Esse registro não inclui a chave do Google, código de conexão ou imagem em base64. Ele mostra a última questão enviada, podendo continuar disponível depois de mudar de questão.

Conversas usam uma única consulta inicial à Interactions API, com a fala e as respostas separadas, para evitar a tentativa anterior da Decision API nesses casos. Outras alternativas e lacunas simples mantêm Decisions. A segunda análise continua opcional para as categorias que passam por Decisions, somente em caso de recusa/baixa confiança, dentro do mesmo orçamento de tempo.

Quando o DOM fornece campos ou marcadores explícitos de lacuna, o leitor preserva [LACUNA] no contexto. Modelos e lacunas múltiplas podem usar esse template sem captura. Se não houver estrutura suficiente, o caminho de imagem é mantido. Para templates com várias lacunas, a quantidade de opções devolvida precisa corresponder aos espaços. Não são inferidas posições a partir de classes arbitrárias.

## Configurações

Abra Configurações no painel ou pelo ícone da extensão. Ative/desative tradução digitada, banco de palavras, alternativas, uma lacuna, lacunas múltiplas por cliques, Siga o modelo, leitura, conversas, pares e interpretação de imagens. Também há controles para segunda análise, avanço automático, pausa em erro, salto de categorias desativadas, escuta, fala e formatos desconhecidos.

Clique em Salvar para aplicar. Preferências ficam neste navegador. Salvar pausa a automação em execução; volte e ative-a novamente quando quiser. Restaurar padrão altera o formulário, exigindo Salvar. O automático começa desligado e pausa ao sair da aba. Falhas de rede, autenticação e cota esgotada pausam; falhas temporárias têm recuperação limitada quando habilitada.

## Captura e privacidade

Na aba do Duolingo, abra o ícone da extensão e use Ativar / testar captura nesta aba. O teste descarta a imagem sem enviá-la ao Google. Aguarde um segundo antes de consultar uma questão com imagem. Quando necessária, a extensão recorta somente a área visível da atividade e envia o recorte ao serviço local e ao Google. Sem autorização ou se a aba mudar, bloqueia a captura. Mantenha toda a atividade visível. A captura acrescenta dados e pode aumentar consumo de cota e latência.

Imagens não são gravadas em arquivo. A extensão não usa microfone. A chave do Google fica em memória no serviço e, opcionalmente, no Gerenciador de Credenciais do Windows; a extensão salva apenas preferências e o código de conexão. O serviço atende em 127.0.0.1:8765 e exige autenticação por esse código. No plano gratuito, o Google pode usar entradas para melhorar produtos. Não compartilhe a chave ou exponha a porta na rede.

## Preenchimento e limites

Banco de palavras e lacunas ordenadas validam os índices e a correspondência entre a frase e as palavras antes de clicar. Em pares, cada clique já confirma uma resposta no Duolingo: o botão manual avisa isso, e o próximo par só é tentado após confirmação. A extensão pausa se não reconhecer essa confirmação. Parar não desfaz respostas/cliques já enviados e pode não cancelar uma consulta já recebida pelo Google.

Áudio, avaliação de fala, pares com áudio, alfabetos e vários campos de digitação ainda não têm suporte validado. As opções dessas atividades determinam se o automático tenta pular ou pausa. Pular depende de um botão disponível. Não posso ouvir agora pode desativar escuta temporariamente no Duolingo.

A IA ainda pode errar. A leitura estruturada melhora o contexto, mas não garante a resposta correta. A extensão não compra vidas nem inicia novas lições automaticamente.

## Serviço

Python 3.10 ou superior, google-genai 3.2.0. O inicializador reutiliza o ambiente de projeto-gemini na pasta ao lado ou cria um próprio. Modelos padrão: Gemini Decision 1 e Gemini 3.5 Flash-Lite; o modo Iniciar-compatibilidade.cmd usa Gemini 4 Hydrogen sem Decisions. Variáveis opcionais: GEMINI_MODEL, GEMINI_USE_DECISIONS=0 e GEMINI_API_KEY.

Clientes são reutilizados e até 64 respostas ficam apenas em memória, com chave incluindo contexto, opções, política de segunda análise e imagem quando houver. Fechar o serviço limpa essa memória. Pode fechar o pop-up de conexão, mas mantenha o serviço aberto ou minimizado. Ctrl+C no terminal encerra o serviço; copie o código pelo botão do pop-up.

## Verificação desta revisão

O HTML real enviado pelo usuário foi analisado localmente com um DOM de teste, sem executar os scripts da página. A leitura recuperou Hurry, kick it to me!, extraiu as duas alternativas sem atalhos, não solicitou captura e clicou na opção 2 com uma resposta do modelo simulada. Não foi feita chamada real ao Google nem controle da página viva do Chrome nesta revisão.

Passaram 18 testes do serviço, testes de serialização com SDK real e transporte HTTP simulado, e os testes da extensão para DOM real, templates, modelos, preenchimento, pares, avanço, salto, cancelamento, configurações, versões, captura e pop-up. A biblioteca usada apenas nos testes não é dependência da extensão e não acompanha o pacote.

## Captura e enquadramento automáticos — 0.5.1

A captura passa a medir textos, imagens e campos da atividade, em vez do tamanho do contêiner com espaços vazios. Se necessário, rola a página e confere novamente o enquadramento antes de enviar o recorte. Isso vale também ao ativar o modo automático: não precisa acionar o teste de imagem em cada atividade. A permissão activeTab do Chrome ainda precisa ser concedida pelo ícone da extensão, e Imagens precisa estar habilitada. A operação é interrompida se a aba ou a questão mudar. Se o conteúdo real não couber na tela, pede redução do zoom em vez de enviar uma imagem cortada.

Testes locais cobrem contêiner grande com conteúdo que cabe, rolagem, cancelamento, conteúdo maior que a tela e o fluxo automático de Siga o modelo com she play, captura, preenchimento e Verificar. Não houve teste da rolagem na página viva do Chrome nem chamada real ao Google nesta revisão. Esta alteração é da extensão: o serviço 0.5.0 pode continuar aberto. Substitua a pasta extension inteira (incluindo capture.js), recarregue a extensão e pressione F5 no Duolingo.

## Verificar após consumir as opções — 0.5.2

O automático usa a identificação da questão capturada antes do preenchimento ao registrar o envio. Não tenta reconstruir o banco de palavras depois de consumir todas as opções. Isso corrige a parada com formato de resposta não suportado imediatamente antes de Verificar. A confirmação do botão, da atividade e do cancelamento permanece. Um teste simula as opções desaparecendo/desativando após os cliques e confirma um único clique em Verificar. Não houve teste ao vivo no Chrome nessa revisão. Correção da extensão: o serviço 0.5.0 ou 0.5.1 pode continuar aberto.

## Recuperação de sobrecarga e limite por minuto — 0.6.0

Configurações > Qualidade da resposta tem Tentar novamente em sobrecarga temporária ou limite por minuto, ativado por padrão. Para erros temporários do provedor 500/502/503/504, o fluxo permite até três novas tentativas, com pausas mínimas de 2, 5 e 10 segundos. Se houver um tempo de espera maior informado pelo Google, ele é respeitado com arredondamento para cima e margem de um segundo. Para 429, só há recuperação automática quando há indícios de limite temporário ou tempo explícito de espera; cota diária, saldo e cobrança não são repetidos. Uma espera acima de 120 segundos pausa e pede tentativa posterior.

O painel mostra contagem regressiva e Parar cancela as próximas tentativas. Trocar de aba, alterar configurações ou mudar a questão também impede reenvios. Uma consulta já recebida pelo Google pode continuar sendo processada. Cada nova tentativa pode consumir cota. Não há troca automática de conta ou modelo, nem alteração de faturamento. Os retries internos do SDK continuam desativados para evitar multiplicar tentativas.

Imagens são reenquadradas antes de uma nova tentativa caso a rolagem ou a janela tenha mudado. O painel volta a aparecer assim que o fundo confirma que a captura terminou, sem ficar escondido durante toda a análise.

Esta atualização muda o serviço: feche o serviço antigo, substitua extension e server completos, abra Iniciar.cmd desta versão e salve o novo código. Recarregue a extensão e pressione F5 no Duolingo.

Testes locais: recuperação após sobrecarga, três tentativas máximas, espera de 12 segundos arredondada para 13, opção desativada, cancelamento, questão alterada, cota diária sem repetição, classificação de erros com classes reais do SDK e regressões da extensão. Passaram 19 testes do serviço e as suítes da extensão. Não houve consulta real ao Google nesta revisão.

Referência oficial da estratégia: https://aistudio.google.com/docs/troubleshooting#retry-strategy.

## Ocultar painel — 0.6.1

Ocultar recolhe o painel para os botões pequenos Duo e Parar no canto da página. Duo abre novamente; Parar continua acessível enquanto recolhido. Ocultar/mostrar não altera a automação, não envia consultas e não pausa uma operação. A preferência fica salva neste navegador e é restaurada nas próximas páginas. O automático ainda começa desligado ao carregar uma página. A captura pode esconder temporariamente esses controles, como já acontecia com o painel.

Verificação local com DOM: ocultar/mostrar, persistir preferência, manter automático ativo ao recolher e parar pelo controle pequeno passaram. Esta mudança é da extensão: o serviço 0.6.0 pode continuar aberto. Substitua extension inteiro, recarregue em chrome://extensions e pressione F5 no Duolingo.

## Tradução completa sem lacuna artificial — 0.6.2

Traduções em textarea com Escreva em / Traduza deixam de marcar o campo de resposta como [LACUNA] dentro do contexto da frase. Quando prompt estiver vazio, o texto original passa a ser informado explicitamente nesse campo. O serviço também normaliza esse formato antigo sem alterar os dados originais, e as instruções distinguem tradução completa de completar uma lacuna. Lacunas reais mantêm seu marcador.

O caso Eu amo frutas! foi testado localmente com DOM e resposta simulada I love fruit!, verificando extração e preenchimento; a normalização do serviço e a preservação das lacunas reais também passaram. Passaram 20 testes do serviço e regressões da extensão. Não houve chamada real ao Google nesta revisão. Atualize extension e server completos e reinicie o serviço para carregar as instruções novas.

## Posição de lacuna perdida na leitura — 0.6.3

Uma lacuna de seleção só usa o caminho exclusivamente textual quando há um marcador [LACUNA] ou um espaço explícito como __ no texto. Se a extração produzir Where can she karate?, sem identificar onde completar, passa a pedir a captura da atividade. Não inventa a posição do espaço. Se Imagens estiver desativado, informa esse limite e aplica a política de pausar/pular.

Testes locais com DOM verificam a captura na ausência do marcador, a ausência de captura quando ele está presente, imagens desativadas e preenchimento da opção practice com resposta simulada. Não houve consulta ao Google nessa revisão. Atualização da extensão: substitua extension completo, recarregue e pressione F5; o serviço atual pode continuar aberto.

## Lembrar a chave do Google — 0.7.0

Abra Iniciar.cmd e, ao informar a chave, marque Lembrar neste usuário do Windows. Ela fica no Gerenciador de Credenciais do Windows como DuoAssistenteGemini/GEMINI_API_KEY, sem ser colocada em texto aberto nos arquivos do projeto ou na extensão. Nas próximas inicializações com o mesmo usuário, o serviço recupera a chave automaticamente. Não marcar mantém o comportamento de uso apenas durante aquela execução.

Configurar-chave.cmd permite inserir ou substituir a chave salva; marque Lembrar para guardá-la. Esquecer-chave.cmd remove somente a credencial deste aplicativo. Reinicie o serviço para trocar a chave em uso; feche-o para apagar a cópia que ainda está em memória. Se GEMINI_API_KEY estiver definida no ambiente, ela tem prioridade sobre a chave salva. Para usar o armazenamento protegido no lugar dessa variável, remova a variável nas configurações do Windows.

A proteção é a do usuário do Windows: outros programas executando nessa mesma conta podem ter acesso às suas credenciais. Não há dependência adicional nem gravação da chave na pasta do projeto. Se o cofre estiver indisponível, é possível usar a chave só na execução atual sem marcar Lembrar.

A chave da API do Google e o código local de conexão são diferentes. Desde 0.7.1, o código local é salvo separadamente no Windows e reutilizado entre inicializações. Na primeira conexão após a atualização, copie e salve o código uma vez na extensão.

Testes: prioridade da variável de ambiente, recuperação sem abrir diálogo, entrada inválida e ausência de chave passaram. Um teste nativo salvou, leu e removeu uma credencial fictícia em um nome temporário exclusivo no Gerenciador de Credenciais. Nenhuma chave real foi acessada ou usada nos testes. Também passaram os 20 testes do serviço; não houve chamada real ao Google nesta revisão.

## Código de conexão salvo — 0.7.1

O serviço salva o código local no Gerenciador de Credenciais do Windows sob DuoAssistenteGemini/LOCAL_CONNECTION_TOKEN. Nas próximas inicializações do mesmo usuário, usa esse mesmo código; a extensão já o mantém no armazenamento do navegador. Após atualizar de uma versão com código temporário, copie o novo código do pop-up e salve na extensão uma única vez.

Configuração inicial: feche o serviço antigo, substitua os arquivos do pacote, abra Iniciar.cmd atualizado, copie o código e clique Salvar conexão na extensão. Ao abrir Iniciar.cmd em outra ocasião, não precisa copiar novamente se o pop-up indicar Código salvo neste usuário do Windows. O pop-up pode ser fechado mantendo o serviço aberto/minimizado.

Redefinir-conexao.cmd remove somente o código local salvo. Feche e reinicie o serviço para gerar outro e copie-o novamente para a extensão. A chave da API do Google não é alterada. Se limpar os dados da extensão, reinstalar a extensão com outro identificador ou trocar de usuário do Windows, pode ser necessário conectar novamente.

Quando o Windows não permitir o armazenamento, o serviço funciona com código temporário e informa essa condição no terminal e no pop-up. Não grava o segredo em texto aberto nos arquivos do projeto. O código continua sendo necessário para autenticar as chamadas locais.

Testes: código existente reutilizado, criação/persistência, alvos separados da API, falha de armazenamento e redefinição passaram. Um teste nativo usou um alvo temporário exclusivo, verificou duas inicializações com o mesmo código, removeu esse alvo e confirmou a geração de outro; o alvo de teste foi removido ao final. Nenhuma chave ou código real do usuário foi acessado nos testes. Também passaram os testes de chave da API e os 20 testes do serviço.

## Índices do banco de palavras — 0.7.2

As opções enviadas à Interactions API passam a ter index explícito (base zero) e text, reduzindo confusão de numeração. Quando uma tradução completa por banco de palavras retorna uma frase formada por opções disponíveis mas com índices inválidos ou incompatíveis, o serviço pode reconstruir a sequência localmente a partir da própria frase devolvida. Não faz outra consulta para isso.

A reconstrução exige cobrir a frase inteira, usa cada botão no máximo uma vez, considera opções com várias palavras e mantém acentos; apenas maiúsculas, pontuação e normalização Unicode são desconsideradas na comparação. A busca tem limite de trabalho. Se a frase contiver palavras indisponíveis, continua bloqueada. Pares e lacunas continuam usando as validações próprias; essa recuperação é só de traduções completas por tokens. A correção dos índices não garante a qualidade da tradução.

Quando o DOM extraiu uma fala/texto de origem específico, o banco de palavras usa esse texto no contexto em vez de incluir banners como Corrija o erro de antes. Testes simulados com as 14 opções enviadas pelo usuário cobrem índices em base um, repetidos e vazios; também cobrem palavras indisponíveis, tokens com várias palavras e impedimento de reutilizar um único botão. Passaram 21 testes do serviço e regressões da extensão. Não houve consulta real ao Google nesta revisão.

Atualize extension e server completos e reinicie o serviço para carregar a correção. A chave da API e o código de conexão salvos no Windows permanecem guardados; não é necessário redefini-los.

## Tradução limitada ao banco de palavras — 0.7.3

Para traduções completas por tokens, a Interactions API agora recebe um schema que solicita apenas supported e indices. Cada índice é limitado por enum aos botões disponíveis e a quantidade máxima corresponde ao número de opções. A frase é montada localmente a partir das opções selecionadas. A unicidade dos índices continua sendo validada pelo serviço, pois uniqueItems não é uma restrição garantida pelo provedor. Não há uma tradução livre separada que possa entrar em conflito com o banco de palavras.

Isso reduz falhas de formatação ou de escolha de sinônimos indisponíveis, mas não garante a tradução: o modelo ainda precisa escolher os botões e sua ordem corretamente. Pares, lacunas e respostas digitadas mantêm seus formatos próprios. A recuperação anterior de índices fica disponível para compatibilidade com respostas que ainda incluam answer.

Os dois exemplos enviados foram testados com respostas simuladas apenas de índices: O tratamento não é doloroso nem caro; Este material não rasga nem perde a cor. Os testes verificam montagem, schema, índices repetidos, índice fora do banco e tipo inválido. Também foi usado o SDK real com transporte HTTP simulado para verificar o envio desse schema e a leitura da resposta. Passaram 22 testes do serviço, testes de chave/conexão e regressões da extensão. Não houve chamada real ao Google.

Atualize extension e server completos e reinicie o serviço. A chave e o código de conexão salvos não precisam ser redefinidos. Referência: https://aistudio.google.com/docs/structured-output.

## Revisão de índices e pulo explícito — 0.7.4

O controle Permitir pular atividades sem responder começa desligado, inclusive para preferências antigas que ainda não possuem esse campo. Assim, o automático pausa em tipos sem suporte em vez de pular. Para habilitar pulo de áudio/fala/tipos desativados ou desconhecidos, marque esse controle e a categoria correspondente. Uma recusa ou erro da IA nunca aciona Pular, mesmo com o pulo habilitado. Falhas de leitura de um formato conhecido também pausam em vez de serem tratadas como tipo desconhecido.

A seleção por banco de palavras usa instruções próprias e curtas, sem misturar regras de pares, campos digitados e lacunas. Quando supported=true mas os índices vierem vazios, repetidos ou fora do banco, há no máximo uma revisão por Interactions se a segunda análise estiver habilitada e houver tempo restante no orçamento original de 45 segundos. A revisão recebe a seleção inválida e pede uma frase completa com o banco disponível. Não se removem índices repetidos mecanicamente. Se a revisão continuar inválida, a operação pausa sem clicar. Erros de API continuam na política separada de tentativas temporárias.

A revisão pode consumir uma consulta adicional; pode ser desativada em Qualidade da resposta. Os testes simulam a seleção com dois usos de nem no exemplo This material neither tears nor loses its color., seguida da seleção válida Este material não rasga nem perde a cor, e verificam duas chamadas no máximo, pausa em falha persistente, opção desativada, recusa sem Pular, pulo desligado e pulo explicitamente permitido. Passaram 23 testes do serviço e regressões da extensão/SDK; não houve consulta real ao Google nesta revisão.

Atualize extension e server completos, reinicie o serviço, recarregue a extensão e pressione F5. A chave e o código de conexão salvos permanecem.

## Confirmar cliques e precisão de tradução — 0.7.5

O preenchimento por tokens passa a conferir o que o site registrou após cada clique. Quando há uma área de resposta reconhecida, compara a sequência selecionada ao plano de índices. Caso contrário, exige uma mudança observável no botão de origem, como desativação, remoção ou movimentação. Se não houver confirmação após uma espera limitada, pausa antes de clicar em Verificar, sem repetir o clique e arriscar remover uma palavra já selecionada. A comparação final não substitui uma avaliação da tradução: uma seleção semanticamente errada pelo modelo ainda pode ser preenchida.

A mensagem específica de falha deixa de ser substituída por Questão alterada logo depois de um preenchimento parcial. Ao pausar, o monitor registra o estado corrente da página antes de continuar observando mudanças futuras.

Configurações > Qualidade da resposta inclui Priorizar precisão nas traduções, ativado por padrão. Para banco de palavras nos modelos Flash-Lite/Flash compatíveis, usa thinking_level low em vez de minimal. Isso pode aumentar tempo e consumo de tokens, mas não acrescenta automaticamente uma consulta. Desmarque para voltar a minimal. As instruções reforçam verbos como ser em have to be e ordem de adjetivos no idioma de destino. Não há garantia de acerto semântico.

Teste local com DOM simula Você não tem de ser rico para obter um sorriso perfeito e confirma um único Verificar após todos os cliques; simula também um clique em ser não registrado e confirma a pausa, ausência de Verificar e preservação da mensagem de erro. Os 23 testes do serviço e regressões da extensão passaram. O SDK real com transporte simulado foi verificado; não houve consulta real ao Google nesta revisão.

Atualize extension e server completos e reinicie o serviço. A chave e o código de conexão salvos permanecem. Na captura enviada, a frase esperada é Você não tem de ser rico para obter um sorriso perfeito.

## Revisão semântica antes de preencher — 0.8.0

Configurações > Qualidade da resposta inclui Revisar o sentido da tradução antes de preencher, ativado por padrão. Para traduções completas por banco de palavras, uma segunda análise compara a seleção candidata com a origem, conferindo possessivos, verbos, preposições e ordem natural dos adjetivos. Uma sequência de índices válida não é mais considerada suficiente para dispensar essa revisão quando a opção estiver ativada. A frase final da segunda análise passa por todas as validações antes dos cliques.

Há no máximo uma consulta adicional, dentro do orçamento de tempo original de 45 segundos. Se já houve correção de formato, essa consulta também pede revisão completa da tradução, sem uma terceira chamada. Se faltar tempo ou a revisão não terminar, pausa sem preencher. A opção exige serviço atualizado, aumenta latência e consumo de cota e pode ser desativada. A revisão é feita por IA e não garante acerto.

O teste Our app helps you get in shape by creating weekly goals. simula uma primeira sequência com palavras faltando e ordem errada, seguida da sequência O nosso app te ajuda a ficar em forma criando objetivos semanais. Também confirma que revisão incompleta bloqueia e opção desativada usa uma chamada. Passaram 24 testes do serviço e a verificação de cliques; não houve chamada real ao Gemini nesta revisão.

Atualize extension e server completos e reinicie o serviço. A chave da API e o código local salvos permanecem.

</details>
