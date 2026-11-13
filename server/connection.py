"""Persistent local connection token, separate from the Google API key."""
import re
import secrets
from windows_vault import load,save,forget

TARGET='DuoAssistenteGemini/LOCAL_CONNECTION_TOKEN'


def connection_token(target=TARGET):
    try:token=load(target)
    except (OSError,UnicodeError):
        return secrets.token_urlsafe(32),False
    if isinstance(token,str) and re.fullmatch(r'[A-Za-z0-9_-]{43,128}',token):
        return token,True
    token=secrets.token_urlsafe(32)
    try:save(token,target)
    except (OSError,ValueError):return token,False
    return token,True


if __name__=='__main__':
    import sys
    from tkinter import messagebox
    if '--reset' in sys.argv:
        try:
            forget(TARGET)
            messagebox.showinfo('Duo Assistente','Código salvo removido. Feche e reinicie o serviço para gerar outro. Depois salve o novo código na extensão. A chave do Google não foi alterada.')
        except OSError:messagebox.showerror('Duo Assistente','O Windows não permitiu remover o código salvo. Nenhum código foi exibido.')
