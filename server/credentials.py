import os
from windows_vault import load, save, forget


def valid_key(key):
    return bool(key) and all(33 <= ord(char) <= 126 for char in key)


def read_key(prompt=True,force_prompt=False):
    if not force_prompt:
        key=os.environ.get('GEMINI_API_KEY','').strip()
        if key:
            if not valid_key(key):raise ValueError('GEMINI_API_KEY contém espaços internos ou caracteres inválidos.')
            return key
        try:key=load()
        except (OSError,UnicodeError):key=None
        if key and valid_key(key):return key
    if not prompt:
        raise ValueError('Nenhuma chave configurada. Abra Configurar-chave.cmd para inserir sua chave. Não envie a chave pelo chat.')
    import tkinter as tk
    from tkinter import simpledialog,messagebox
    root=tk.Tk();root.withdraw();root.attributes('-topmost',True)
    class KeyDialog(simpledialog.Dialog):
        def body(self,master):
            tk.Label(master,text='Cole sua chave completa do Google Gemini.\nEla não será mostrada no terminal nem enviada ao chat.',justify='left').grid(row=0,column=0,pady=8,sticky='w')
            self.field=tk.Entry(master,show='*',width=52);self.field.grid(row=1,column=0,pady=8)
            self.remember=tk.BooleanVar(master,value=False)
            tk.Checkbutton(master,text='Lembrar neste usuário do Windows',variable=self.remember,state='normal' if os.name=='nt' else 'disabled').grid(row=2,column=0,sticky='w')
            tk.Label(master,text='Ao marcar, a chave fica no Gerenciador de Credenciais do Windows.\nSem marcar, ela vale apenas enquanto o serviço estiver aberto.',justify='left',wraplength=430).grid(row=3,column=0,pady=8,sticky='w')
            return self.field
        def validate(self):
            key=self.field.get().strip()
            if not valid_key(key):
                messagebox.showerror('Confira a colagem','A chave está vazia ou contém espaços internos ou caracteres invisíveis.',parent=self);return False
            try:
                if self.remember.get():save(key)
                elif force_prompt and os.name=='nt':forget()
            except (OSError,ValueError):
                messagebox.showerror('Não foi possível salvar','O Windows não permitiu guardar a chave. Tente novamente ou desmarque Lembrar para usar só nesta execução.',parent=self);return False
            self.result=key;return True
    try:
        dialog=KeyDialog(root,title='Duo Assistente — chave do Gemini')
        if not dialog.result:raise ValueError('Entrada de chave cancelada. Nenhuma chamada à API foi feita.')
        return dialog.result
    finally:root.destroy()


if __name__=='__main__':
    import sys
    from tkinter import messagebox
    try:
        if '--forget' in sys.argv:
            forget();messagebox.showinfo('Duo Assistente','Chave salva removida do Windows. Feche o serviço atual para apagar também a cópia em memória.')
        else:
            read_key(force_prompt=True);messagebox.showinfo('Duo Assistente','Se marcou Lembrar, a chave foi salva no Windows. Sem marcar, ela não ficará guardada. Abra ou reinicie Iniciar.cmd para continuar.')
    except (OSError,ValueError):messagebox.showerror('Duo Assistente','Operação não concluída. A chave não foi exibida nem enviada ao Google.')
