# Duo Assistente Gemini

Extensão para Chrome com um serviço local Python que lê atividades do Duolingo e solicita sugestões ao Google Gemini. Versão 0.8.0.

## Recursos

- Leitura estruturada de texto, alternativas e campos pelo DOM.
- Tradução digitada, banco de palavras, alternativas, lacunas, modelos gramaticais, leitura, conversas e pares de palavras.
- Captura opcional da área da atividade, com enquadramento automático.
- Painel recolhível, configurações por atividade, preenchimento manual e modo automático.
- Revisão opcional do sentido da tradução e recuperação limitada de falhas temporárias.
- Chave e código de conexão guardados opcionalmente no Gerenciador de Credenciais do Windows.

A IA pode errar. Testes de fluxo não garantem a qualidade das traduções. Áudio, avaliação de fala, pares com áudio e alfabetos não têm suporte completo. O projeto não é afiliado ao Duolingo ou ao Google.

## Instalação no Windows

1. Instale Python 3.10 ou superior, disponível no terminal como `python`.
2. Baixe e extraia este repositório.
3. Abra `Iniciar.cmd`. Ele prepara o ambiente e instala `google-genai==3.2.0`.
4. Informe sua chave do Gemini na janela de senha. Marque Lembrar para guardá-la no Windows.
5. No Chrome, abra `chrome://extensions`, ative Modo do desenvolvedor e use Carregar sem compactação, selecionando **extension**.
6. No ícone da extensão, salve o código local mostrado pelo serviço. O código é reutilizado nas próximas inicializações no mesmo usuário do Windows.
7. Abra uma lição e confira a sugestão antes de usar o preenchimento ou o automático.

Para imagens, abra o ícone da extensão na aba do Duolingo e use Ativar / testar captura. Habilite as categorias desejadas em Configurações. Pular é desligado por padrão; erros da IA sempre pausam.

## Chaves e conexão

- `Configurar-chave.cmd`: inserir ou trocar a chave; marque Lembrar para guardá-la.
- `Esquecer-chave.cmd`: remover a chave salva.
- `Redefinir-conexao.cmd`: remover o código local; reinicie o serviço para gerar outro.
- `GEMINI_API_KEY`: alternativa de configuração pelo ambiente, com prioridade sobre a chave salva.

Nunca publique sua chave ou código de conexão. Eles não acompanham este repositório. O serviço escuta em `127.0.0.1:8765`; mantenha-o restrito à máquina local.

## Custos e privacidade

Textos e, quando habilitado, recortes da atividade são enviados ao Google. Revisões e tentativas adicionais podem aumentar consumo de cota e demora. Disponibilidade, limites e cobrança dependem do projeto no provedor. A captura usa `activeTab`; a extensão não usa o microfone.

## Desenvolvimento e testes

Arquivos da extensão estão em `extension/`; o serviço está em `server/`. Execute a partir da raiz:

```powershell
python -m pip install -r requirements.txt
python -m unittest discover -s tests -p "test_*.py"
node tests/test_retry.cjs
node tests/test_auto_capture.cjs
```

Os testes de geração usam respostas simuladas, sem chamadas ao Google. No Windows, alguns testes criam e removem credenciais fictícias com nomes temporários exclusivos. Nenhuma credencial real é lida nesses testes.

Detalhes de configuração e limitações: [LEIA-ME.md](LEIA-ME.md).
