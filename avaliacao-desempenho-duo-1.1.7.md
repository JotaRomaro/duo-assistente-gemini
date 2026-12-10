# Avaliação de desempenho do Duo Assistente Gemini

**Versão avaliada:** extensão 1.1.6 e serviço 1.1.7, do pacote duo-assistente-gemini-1.1.7.zip. O ZIP passou no teste de integridade. Os 39 arquivos do pacote correspondem, byte a byte, aos arquivos do projeto. O pacote tem 78.400 bytes e os scripts da extensão somam 64.459 bytes descompactados.

## Resultado executivo

O serviço local acrescentou menos de 1 ms na mediana no teste HTTP com o Gemini simulado. Os principais candidatos a aumentar o tempo real são a consulta externa, a segunda análise, a captura de imagem e as esperas de segurança entre cliques. O principal risco de confiabilidade continua sendo interpretar mudanças na interface do Duolingo, sobretudo em lacunas com botões e transições após Verificar.

## Método e resultados

- **49 testes Python passaram**, cobrindo validação, rotas, autenticação, alternativas, lacunas e banco de palavras.
- **3 suítes Node.js passaram**, cobrindo captura, comunicação com o serviço e retentativas.
- **29 cenários locais no Chrome passaram**, incluindo ordem das palavras, preenchimento manual e automático, cancelamento, substituição da questão, recaptura, edição antes do envio, recuperação e opções.
- **Benchmark HTTP local:** 100 requisições sequenciais para cada linha abaixo, após aquecimento. O serviço ouviu em loopback, numa porta de teste. A chamada Gemini foi substituída por retorno imediato. O cronômetro incluiu conexão HTTP e leitura/decodificação da resposta. As três séries foram rodadas em sequência na mesma máquina.
- **Concorrência:** com o bloqueio de consulta ocupado, uma segunda requisição recebeu HTTP 409.
- Latência do Gemini ao vivo, precisão semântica, duração de uma lição real, uso de CPU/RAM e comportamento da página atual do Duolingo continuam sem medição. Os testes de navegador usam páginas locais e respostas simuladas. A aprovação nesses testes mede o comportamento nos cenários cobertos.

| Operação local | Mediana | p95 |
|---|---:|---:|
| Verificar serviço | 0,81 ms | 16,51 ms |
| Resolver sem cache, com modelo simulado | 0,91 ms | 16,27 ms |
| Resolver com cache | 0,70 ms | 15,37 ms |

O p95 foi calculado em cada lote de 100. A diferença entre os valores das séries é pequena para este teste. O benefício do cache em produção vem principalmente de evitar a chamada externa. Todas as 100 leituras da série com cache retornaram cached=true, sem chamar o modelo. Após a série de questões distintas, o cache manteve 64 entradas.

## Etapas da extensão

| Etapa | Comportamento observado no código | Impacto e oportunidade |
|---|---|---|
| Inicialização e leitura | O script carrega nas páginas de www.duolingo.com. Um observador acompanha mudanças na árvore do documento, agenda trabalho em 50 ms e há um intervalo de 1 s com guardas para aba oculta, ocupada ou ociosa. | A extensão fica responsiva sem depender apenas de um temporizador. Páginas que re-renderizam muito podem ocasionar leituras repetidas. Convém medir quantas leituras ocorrem por questão e restringir o observador se houver excesso. |
| Identificação da atividade | Verifica o elemento ativo, os seletores e o texto para classificar o exercício. Compara o elemento e a chave da questão antes de aplicar resposta atrasada. | Boa proteção contra resposta antiga na questão seguinte. Variações do DOM podem produzir pausas legítimas ou falsas. O seletor depende da interface interna da página. |
| Captura | Mede a questão, tenta enquadrá-la até três vezes e confirma a aba e o recorte antes de encaminhar a imagem. O recorte JPEG tem lado máximo de 1.200 px e limite de 1,5 MB antes de Base64. | O caminho visual inclui decodificação, recorte, compressão e envio. Se o enquadramento da mesma questão mudar, permite duas recapturas com 550 ms entre tentativas. Priorizar leitura estruturada quando completa tende a reduzir esse custo. |
| Conexão local | O worker reutiliza a informação de saúde por até 30 s. O teste de saúde tem timeout de 5 s e o fluxo do worker usa 55 s por solicitação. | O benchmark indica baixa sobrecarga em loopback. O prazo do worker é por tentativa. O tempo total observado pelo usuário pode incluir retentativas, captura e montagem. |
| Consulta ao Gemini | O serviço reutiliza os clientes, configura timeout de até 45 s para a análise e usa o tempo restante nos caminhos de segunda análise. Alternativas podem usar Decisions. Leitura e traduções passam por Interactions no desenho atual. | A configuração padrão revisa traduções do banco e permite segunda análise. Algumas atividades bem-sucedidas podem custar duas chamadas externas. É preciso medir o ganho de acerto antes de tornar a revisão seletiva. |
| Banco de palavras | Confere se todos os textos existem no banco e resolve duplicatas usando uma posição para cada botão. A montagem de frase completa percorre combinações com limite de trabalho. | Os testes detectam palavras sem botão e reutilização indevida. Uma resposta montável ainda pode estar semanticamente errada. Uma recusa do modelo também pode ocorrer mesmo quando a resposta cabe no banco. |
| Lacunas e pares | Valida quantidade e ordem de escolhas. Nas lacunas identificadas, verifica um botão visível por espaço. A segunda análise de lacunas clicáveis reage a uma primeira resposta sem sugestão. | Os testes reproduzem variantes de renderização e rejeitam troca de enunciado e lacuna duplicada. É a área que mais merece inspeção em questões reais, pois a versão do site pode usar marcações diferentes. |
| Preenchimento | No automático, espera 250 ms antes de preencher e 150 ms antes de verificar. Os cliques em botões têm espera inicial de 80 ms por item e checagens adicionais se a página demorar a registrar a seleção. | Para 10 botões, o piso calculado dessas esperas é 1,2 s, fora o Gemini, a leitura e a reação da página. Uma espera baseada em mudança confirmada poderia reduzir o custo sem eliminar a proteção. |
| Verificar e avançar | Antes de enviar, compara questão e resposta. Pode esperar aproximadamente 1,8 s por Verificar. A retomada aproveita o preenchimento existente. Avançar tem uma espera de 250 ms e a etapa de resultado tem limite de aproximadamente 12 s. | Os testes confirmam um único clique e bloqueio após edição. Se o botão mudar de rótulo ou a resposta for re-renderizada de maneira inesperada, há risco de pausa. Vale registrar motivos específicos da verificação para diferenciar espera, mudança de questão e leitura incompleta. |
| Cache e concorrência | Cache em memória de até 64 respostas. Chave inclui modelo, configuração e conteúdo da requisição. Sugestões para revisão manual ficam fora do cache. Só há um processamento de solução por vez. | Cache funciona quando a requisição se repete de forma idêntica. Outra aba ou uma análise ainda em andamento pode receber HTTP 409. Uma fila curta com identificação da consulta ativa seria uma melhoria possível após medir a frequência desses conflitos. |
| Retentativas e diagnóstico | O fluxo local prevê até três retentativas para erros marcados como temporários, com esperas mínimas de 2, 5 e 10 s e respeito ao prazo informado pelo serviço, até 120 s por espera. O diagnóstico registra etapa e tipo de atividade. | A recuperação evita repetição indiscriminada em erros permanentes. O tempo ainda pode parecer longo, e o diagnóstico atual não decompõe a duração. A métrica elapsedMs do painel cobre a análise no serviço, enquanto a UX inclui espera, captura, cache, preenchimento e navegação. |

## Prioridades de melhoria

1. **Medir tempos e resultados por etapa.** Registrar leitura, captura, consulta, montagem, Verificar e avanço. Incluir quantidade de chamadas, recapturas, cache e causa da pausa no diagnóstico. Comparar p50/p95 por tipo de questão e modo.
2. **Reproduzir os casos reais mais frequentes.** Priorizar lacunas clicáveis, bancos com textos repetidos e questões visuais. Registrar taxa de conclusão automática, pausas indevidas e cliques duplicados. Testar o DOM real em uma sessão autorizada antes de avaliar robustez em produção.
3. **Medir o custo da segunda análise.** Comparar duas configurações na mesma amostra, com e sem revisão. Medir taxa de sugestão utilizável, acerto, chamadas por questão e tempo até Verificar. Aplicar revisão seletiva se o ganho compensar a latência.
4. **Reduzir esperas por estado confirmado.** Reagir quando a página registrar o botão ou habilitar Verificar, mantendo uma espera máxima. Reexecutar os testes de questão trocada, resposta editada e clique único antes de usar esse caminho no automático.
5. **Avaliar uso de recursos em uma lição inteira.** Medir CPU, memória, eventos de observador e leituras de DOM com texto, imagens e banco longo. Usar esses dados para decidir se o observador precisa de escopo menor.

Durante esta avaliação, os arquivos da extensão e do serviço foram mantidos como estavam.
