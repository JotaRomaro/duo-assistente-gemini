# Duo Assistente Gemini

Extensão para Chrome que sugere respostas de exercícios de idiomas, com um serviço local em Python. A versão atual tem três modos de uso, preenchimento validado e um teste opcional da Groq para questões de texto.

## Primeiros passos

1. No Windows, abra `Iniciar.cmd` e siga as instruções para configurar a chave do Gemini.
2. Em `chrome://extensions`, ative o modo de desenvolvedor e carregue a pasta `extension` sem compactação.
3. Configure a conexão local pelo ícone da extensão. Na primeira lição, use **Só sugerir** para conferir as respostas.

Para experimentar a Groq, abra `Iniciar-Teste-Groq.cmd` no lugar do inicializador padrão. O teste usa a Groq para texto e o Gemini para imagens. O [guia completo](LEIA-ME.md) detalha a configuração.

## Testes e documentação

- Execute `python -m unittest discover -s tests` na raiz do projeto, usando o ambiente Python do serviço.
- Use `Comparar-APIs.cmd` para comparar Groq e Gemini com dez exercícios de texto. Os atalhos de diagnóstico verificam a conexão com a Groq.
- Consulte a [avaliação de desempenho](avaliacao-desempenho-duo-1.1.7.md) e o [registro de progresso](progresso-2026-12-03.md) para ver as medições e mudanças anteriores.
