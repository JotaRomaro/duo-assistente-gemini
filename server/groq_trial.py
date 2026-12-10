"""Optional Groq text provider for the existing exercise solvers."""
import json
import os
import re
from types import SimpleNamespace

MODEL = 'openai/gpt-oss-20b'


def open_trial():
    from groq import Groq

    key = os.environ.get('GROQ_API_KEY', '').strip()
    if not key:
        import tkinter as tk
        from tkinter import simpledialog
        root = tk.Tk()
        root.withdraw()
        root.attributes('-topmost', True)
        try:
            key = (simpledialog.askstring('Teste Groq', 'Cole sua chave da Groq.',
                                          parent=root, show='*') or '').strip()
        finally:
            root.destroy()
    if not re.fullmatch(r'gsk_[A-Za-z0-9_-]+', key):
        raise SystemExit('Teste cancelado ou chave da Groq inválida.')
    return GroqTrial(Groq(api_key=key, max_retries=0, timeout=25), key)


class GroqTrial:
    def __init__(self, client, key):
        self.client = client
        self.key = key
        self.interactions = self

    def create(self, *, model, store, system_instruction, input, response_format, generation_config, timeout):
        from groq import APIConnectionError, APIStatusError

        if not isinstance(input, str):
            raise ValueError('O teste Groq aceita apenas questões de texto.')
        schema = json.dumps(response_format['schema'], ensure_ascii=False)
        try:
            response = self.client.chat.completions.create(
                model=model,
                messages=[{'role':'system','content':system_instruction+'\nResponda em JSON conforme este esquema: '+schema},
                          {'role':'user','content':input}],
                response_format={'type':'json_object'},
                timeout=min(timeout, 25),
            )
        except APIStatusError as error:
            raise ValueError(f'A Groq retornou HTTP {error.status_code}.') from None
        except APIConnectionError:
            raise ValueError('Falha de conexão ou timeout na Groq.') from None
        if not response.choices:
            return SimpleNamespace(status='incomplete', output_text=None)
        choice = response.choices[0]
        return SimpleNamespace(status='completed' if choice.finish_reason=='stop' else 'incomplete',
                               output_text=choice.message.content)

    def close(self):
        self.client.close()
