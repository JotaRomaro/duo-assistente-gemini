"""Compare the same ten text exercises without changing the extension."""
import getpass
import json
import os
import re
import statistics
import sys
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

CASES = [
    ("Traduza: fatias finas de presunto", ["thin","slices","of","ham","tomato"], [0,1,2,3]),
    ("Traduza: O nosso app te ajuda a ficar em forma e ter mais confiança.",
     ["in","confidence","wasn't","Our","and","more","shape","app","here","have","orange","you","helps","get"],
     [3,7,12,11,13,0,6,4,9,5,1]),
    ("Traduza: It's neither expensive nor difficult to use.",
     ["se","chato","é","caro","difícil","Isto","nem","não","usar","exercitar","de"], [5,7,2,3,6,4,10,8]),
    ("Preencha em ordem: When ___ change your mind? Honey, ___ say I could buy one!", ["you did","did you"], [1,0]),
    ("Preencha em ordem: I considered not ___ the form. Should I ___ it?", ["complete","completing"], [1,0]),
    ("Preencha em ordem: Our cleaner will save you ___ time ___ money!", ["and","both"], [1,0]),
    ("Escolha: Everyone can use this pan and cook like a professional. This product...",
     ["can fix your computer","will help you cook","is only for wealthy people"], [1]),
    ("Traduza: She never drinks coffee at night.", ["Ela","nunca","bebe","café","à","noite","chá"], [0,1,2,3,4,5]),
    ("Escolha: I have lived here ___ 2022.", ["since","for","at"], [0]),
    ("Escolha: Maria planned to take the bus, but it was late, so she walked. How did she travel?",
     ["by bus","on foot","by car"], [1]),
]
SCHEMA = {"type":"object","properties":{"indices":{"type":"array","items":{"type":"integer"}}},
          "required":["indices"],"additionalProperties":False}
INSTRUCTION = ("Resolva a atividade. Selecione os índices das opções, começando em zero, "
               "na ordem correta. Use cada opção no máximo uma vez. Para escolha única, "
               'retorne um índice. Responda somente em JSON no formato {"indices":[0]}. '
               'Se não puder resolver, use {"indices":[]}.')


def clean_key(value):
    value = value.strip(' \t\r\n\ufeff\u200b')
    quotes = {'"':'"', "'":"'", '“':'”', '‘':'’'}
    if len(value) >= 2 and quotes.get(value[0]) == value[-1]:
        value = value[1:-1].strip(' \t\r\n\ufeff\u200b')
    return value


def groq_key_dialog():
    import tkinter as tk
    from tkinter import simpledialog

    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    try:
        value = simpledialog.askstring('Chave da Groq', 'Cole a chave da Groq com Ctrl+V.',
                                       show='*', parent=root)
        if value is None:
            raise ValueError('Entrada da chave da Groq cancelada.')
        return value
    finally:
        root.destroy()


def clean_groq_key(value):
    value = clean_key(value)
    candidates = set(re.findall(r'(?<![A-Za-z0-9_-])gsk_[A-Za-z0-9_-]+', value))
    return next(iter(candidates)) if len(candidates) == 1 else value


def key(name, fresh=False):
    value = '' if fresh else os.environ.get(name, '').strip()
    if not value and name == 'GEMINI_API_KEY':
        sys.path.insert(0, str(Path(__file__).parent / 'server'))
        try:
            from credentials import read_key
            value = read_key(prompt=False)
        except (ImportError, ValueError):
            pass
    value = clean_key(value)
    if not value:
        if name == 'GROQ_API_KEY' and os.name == 'nt':
            value = groq_key_dialog()
        else:
            value = getpass.getpass(f'{name} (entrada oculta): ')
    value = clean_groq_key(value) if name == 'GROQ_API_KEY' else clean_key(value)
    if not value:
        raise ValueError(f'{name} está vazia.')
    if name == 'GROQ_API_KEY' and not re.fullmatch(r'gsk_[A-Za-z0-9_-]+', value):
        raise ValueError('Não encontrei uma chave Groq começando com gsk_ no texto colado.')
    if any(not 33 <= ord(char) <= 126 for char in value) or '"' in value or "'" in value:
        raise ValueError(f'{name}: copie o valor secreto da chave. Cole somente a chave, sem o nome, comando ou cabeçalho.')
    return value


def post(url, headers, payload):
    req = Request(url, json.dumps(payload).encode(), {**headers, 'Content-Type':'application/json'})
    with urlopen(req, timeout=25) as response:
        return json.load(response)


def groq(secret, prompt):
    from groq import APIConnectionError, APIStatusError, Groq

    try:
        with Groq(api_key=secret, max_retries=0, timeout=25) as client:
            reply = client.chat.completions.create(
                model='openai/gpt-oss-20b',
                messages=[{'role':'system','content':INSTRUCTION},{'role':'user','content':prompt}],
                response_format={'type':'json_object'})
            return reply.choices[0].message.content
    except APIStatusError as error:
        raise GroqRequestError(f'HTTP {error.status_code}') from None
    except APIConnectionError:
        raise GroqRequestError('falha de rede ou timeout') from None


class GroqRequestError(Exception):
    pass


def gemini(secret, prompt):
    data = post('https://generativelanguage.googleapis.com/v1beta/interactions',
                {'x-goog-api-key':secret}, {
                    'model':'gemini-3.5-flash-lite','system_instruction':INSTRUCTION,'input':prompt,
                    'store':False,'generation_config':{'thinking_level':'minimal'},
                    'response_format':{'type':'text','mime_type':'application/json','schema':SCHEMA}})
    return ''.join(part['text'] for step in data.get('steps', []) if step.get('type')=='model_output'
                   for part in step.get('content', []) if part.get('type')=='text')


def classify(raw, options, expected):
    answer = json.loads(raw)['indices']
    if not isinstance(answer,list) or any(type(i) is not int or not 0<=i<len(options) for i in answer):
        return 'formato inválido'
    if len(set(answer))!=len(answer):
        return 'botão repetido'
    if not answer:
        return 'sem sugestão'
    if len(answer)!=len(expected):
        return 'quantidade incorreta'
    return 'correta' if answer==expected else 'diverge da referência'


def http_failure(error, secrets):
    label = f'HTTP {error.code}'
    try:
        body = error.read(8192)
        if not body.strip():
            return f'{label}: servidor devolveu corpo vazio'
        try:
            decoded = json.loads(body)
        except ValueError:
            content_type = error.headers.get_content_type()
            if content_type != 'text/plain':
                return f'{label}: corpo não JSON (tipo {content_type})'
            message = body.decode('utf-8', errors='replace')
        else:
            details = decoded.get('error', {}) if isinstance(decoded, dict) else {}
            message = details.get('message', '') if isinstance(details, dict) else ''
        if not isinstance(message, str):
            return label
        for secret in secrets:
            message = message.replace(secret, '[chave oculta]')
        message = re.sub(r'gsk_[A-Za-z0-9_-]+', '[chave oculta]', message)
        message = ' '.join(message.split())[:220]
        return f'{label}: {message}' if message else f'{label}: JSON sem mensagem de erro'
    except (ValueError, AttributeError, OSError):
        return label
    finally:
        error.close()


def main():
    if '--autoteste' in sys.argv:
        assert clean_key(' \ufeff"gsk_exemplo"\r\n')=='gsk_exemplo'
        assert clean_key('“gsk_exemplo”')=='gsk_exemplo'
        assert clean_groq_key('export GROQ_API_KEY="gsk_exemplo"')=='gsk_exemplo'
        assert clean_groq_key('Authorization: Bearer gsk_exemplo')=='gsk_exemplo'
        for _, options, expected in CASES:
            assert classify(json.dumps({'indices':expected}),options,expected)=='correta'
        assert classify('{"indices":[true]}',['a'],[0])=='formato inválido'
        assert classify('{"indices":[0,0]}',['a'],[0])=='botão repetido'
        print('Amostra e verificação local OK.')
        return
    if '--diagnostico-groq-sdk' in sys.argv:
        try:
            from groq import APIConnectionError, APIStatusError, Groq
        except ImportError:
            raise ValueError('SDK da Groq ausente. No PowerShell, execute: python -m pip install groq') from None
        secret = key('GROQ_API_KEY', fresh=sys.stdin.isatty())
        try:
            with Groq(api_key=secret, max_retries=0, timeout=25) as client:
                reply = client.chat.completions.create(
                    model='openai/gpt-oss-20b',
                    messages=[{'role':'user','content':'Reply with OK.'}])
                print('SDK oficial: resposta recebida' if reply.choices else 'SDK oficial: sem escolhas')
        except APIStatusError as error:
            blocked = ' — Cloudflare 1010' if 'error code: 1010' in error.response.text else ''
            print(f'SDK oficial: HTTP {error.status_code}{blocked}')
        except APIConnectionError:
            print('SDK oficial: falha de conexão ou timeout')
        return
    if '--diagnostico-groq' in sys.argv:
        if not sys.stdin.isatty() and not os.environ.get('GROQ_API_KEY'):
            raise ValueError('Abra o diagnóstico em um terminal interativo.')
        secret = key('GROQ_API_KEY', fresh=sys.stdin.isatty())
        headers = {'Authorization':'Bearer '+secret}
        try:
            request = Request('https://api.groq.com/openai/v1/models/openai/gpt-oss-20b', headers=headers)
            with urlopen(request, timeout=25) as response:
                print(f'Consulta do modelo: HTTP {response.status}', flush=True)
        except HTTPError as error:
            print('Consulta do modelo: '+http_failure(error,[secret]),flush=True)
        except (TimeoutError,URLError):
            print('Consulta do modelo: falha de rede ou timeout',flush=True)
        try:
            response = post('https://api.groq.com/openai/v1/chat/completions',headers,{
                'model':'openai/gpt-oss-20b','messages':[{'role':'user','content':'Reply with OK.'}]})
            print('Geração mínima: resposta recebida' if response.get('choices') else 'Geração mínima: sem escolhas')
        except HTTPError as error:
            print('Geração mínima: '+http_failure(error,[secret]))
        except (TimeoutError,URLError):
            print('Geração mínima: falha de rede ou timeout')
        except (ValueError,AttributeError):
            print('Geração mínima: resposta inesperada')
        return
    if not sys.stdin.isatty() and not all(os.environ.get(n) for n in ('GROQ_API_KEY','GEMINI_API_KEY')):
        raise ValueError('Abra o script em um terminal interativo para inserir as chaves com entrada oculta.')
    try:
        import groq as groq_sdk
    except ImportError:
        raise ValueError('SDK da Groq ausente. No PowerShell, execute: python -m pip install groq') from None
    providers = [('Groq',groq,key('GROQ_API_KEY')),('Gemini',gemini,key('GEMINI_API_KEY'))]
    secrets = [secret for _, _, secret in providers]
    scores = {name:[] for name,_,_ in providers}
    lines = ['Comparação Groq × Gemini', '']
    for number,(question,options,expected) in enumerate(CASES,1):
        prompt = json.dumps({'questao':question,'opcoes':options},ensure_ascii=False)
        for name,call,secret in (providers if number%2 else providers[::-1]):
            start = time.perf_counter()
            try:
                outcome = classify(call(secret,prompt),options,expected)
            except HTTPError as error:
                outcome = http_failure(error, secrets)
            except GroqRequestError as error:
                outcome = str(error)
            except (TimeoutError,URLError):
                outcome = 'falha de rede ou timeout'
            except (ValueError,TypeError,KeyError,IndexError):
                outcome = 'resposta inválida'
            elapsed = time.perf_counter()-start
            scores[name].append((outcome,elapsed))
            line = f'{number:02d} {name}: {outcome} ({elapsed:.2f} s)'
            lines.append(line)
            print(line,flush=True)
    lines.extend(['', 'Resumo'])
    for name, rows in scores.items():
        correct = sum(status=='correta' for status,_ in rows)
        usable = sum(status in ('correta','diverge da referência') for status,_ in rows)
        comparable = [elapsed for status,elapsed in rows if status in ('correta','diverge da referência')]
        latency = f'{statistics.median(comparable):.2f} s' if comparable else 'indisponível'
        line = f'{name}: {correct}/10 iguais à referência, {usable}/10 montáveis, mediana das montáveis {latency}.'
        lines.append(line)
        print(line)
    report = Path(__file__).resolve().with_name('resultado-comparacao-apis.txt')
    report.write_text('\n'.join(lines)+'\n', encoding='utf-8-sig')
    print(f'\nResultado salvo em {report}')


if __name__=='__main__':
    try:
        main()
    except (ValueError, KeyboardInterrupt) as error:
        raise SystemExit(str(error) or 'Teste cancelado.') from None
