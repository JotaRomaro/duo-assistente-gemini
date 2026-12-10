# Levantamento de atividades de idiomas do Duolingo

Pesquisa em 12/11/2026. Este catálogo reúne famílias descritas pelo Duolingo e identificadores encontrados em código público. Não é uma lista oficial exaustiva nem uma garantia de que todas as variantes continuam presentes na versão web atual. Não inclui o Duolingo English Test, que é outro produto.

## Famílias e situação do Duo Assistente

| Família | Situação nesta extensão |
|---|---|
| Tradução digitada | Implementada; usuário informou funcionamento |
| Tradução por banco de palavras | Implementada; usuário informou funcionamento |
| Escolher significado/alternativa escrita | Implementada; usuário informou funcionamento |
| Completar uma lacuna digitando | Implementada; testes locais simulados, precisa confirmação na página real |
| Completar uma lacuna clicando numa opção | Adicionada em 0.3.2; testes locais simulados, precisa confirmação na página real |
| Lacunas múltiplas digitadas | Desde a 0.9.0, aceita de dois a doze campos em modelos textuais reconhecidos. Testado no Chrome com atividades simuladas. |
| Lacunas múltiplas por cliques | Implementadas em 0.4.2 com captura de imagem; testes simulados, precisa confirmação na página real |
| Seguir modelo gramatical com tokens | Implementado em 0.4.5 com captura e sequência de palavras; testes simulados |
| Relacionar pares de palavras | Implementada em 0.4.3; confirmação após cada par; testes simulados, falta confirmação na página real |
| Compreensão de leitura, diálogos e julgamento | Leitura e diálogos textuais implementados; julgamento sem suporte específico |
| Selecionar/relacionar imagens | Seleção visual implementada com captura opcional em 0.4.1; relacionar pares ainda sem suporte |
| Ouvir e digitar, ordenar palavras ou escolher | Identificada; captura e análise de áudio não implementadas |
| Relacionar áudio com palavras / discriminar sons | Identificada; ainda não implementada |
| Pronúncia, fala e conversas | Identificada; gravação/avaliação de voz não implementada |
| Caracteres, escrita e pronúncia de alfabetos | Identificada; ainda não implementada |
| Histórias e recursos de conversação | Família adicional descrita pelo Duolingo; sem implementação específica |

## Identificadores encontrados em projetos públicos

Registros de terceiros incluem: translate, name, select, assist, gapFill, match, completeReverseTranslation, form, judge, readComprehension, dialogue, listen, listenTap, listenComprehension, selectTranscription, speak, characterIntro, characterSelect, characterMatch e selectPronunciation. Os nomes ajudam a reconhecer a interface, mas não substituem o teste dos elementos e ações de cada atividade. Nem todo nome corresponde a uma interação única.

A extensão também mantém identificadores usados na adaptação anterior de lacunas, incluindo partialReverseTranslate. Essa lista não autoriza tratá-los todos como implementados.

## O que a pesquisa permite concluir

Podemos organizar o reconhecimento por família e criar testes representativos. Apenas liberar todos os nomes na extensão faria atividades diferentes receberem ações erradas. Áudio, fala, pares e campos múltiplos exigem caminhos próprios. Imagens têm um caminho de captura opcional desde 0.4.1. Um tipo desconhecido deve continuar pausando a automação e informando o limite.

Para a imagem enviada pelo usuário, gapFill é uma identificação provável baseada no formato e no projeto público, não uma confirmação obtida do DOM da sessão. A correção 0.3.2 aceita esse tipo e reconhece o enunciado de lacuna quando há opções textuais reconhecidas.

## Fontes

- [Duolingo: atividades de imersão, lacunas, diálogos e compreensão](https://blog.duolingo.com/new-immersion-exercises-maximize-your-language-learning/).
- [Duolingo: atividades de escuta](https://blog.duolingo.com/covering-all-the-bases-duolingos-approach-to-listening-skills/).
- [Duolingo: fala e conversação](https://blog.duolingo.com/covering-all-the-bases-duolingos-approach-to-speaking-skills/).
- [Duolingo: sons e pronúncia](https://blog.duolingo.com/duolingo-english-sounds-tab/).
- [Duolingo Hard Mode: histórico de implementação, incluindo gapFill](https://github.com/Stupidoodle/duolingo-hard-mode/blob/master/CHANGELOG.md).
- [Registro público de identificadores, versão histórica](https://gist.github.com/ragil-itsavirus/c8331ec2a007a6862e7885b15661ab11).

Os artigos do Duolingo sustentam as famílias pedagógicas. O código de terceiros fornece indícios sobre nomes internos; não é documentação oficial de estabilidade da interface. A implementação desta extensão continua analisando o texto visível com Gemini.
