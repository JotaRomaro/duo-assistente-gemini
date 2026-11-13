"""Store only this app's credential in the current Windows user's vault."""
import ctypes
from ctypes import wintypes
import os

TARGET = 'DuoAssistenteGemini/GEMINI_API_KEY'


class Credential(ctypes.Structure):
    _fields_ = [('Flags',wintypes.DWORD),('Type',wintypes.DWORD),
                ('TargetName',wintypes.LPWSTR),('Comment',wintypes.LPWSTR),
                ('LastWritten',wintypes.FILETIME),('CredentialBlobSize',wintypes.DWORD),
                ('CredentialBlob',ctypes.POINTER(ctypes.c_ubyte)),('Persist',wintypes.DWORD),
                ('AttributeCount',wintypes.DWORD),('Attributes',ctypes.c_void_p),
                ('TargetAlias',wintypes.LPWSTR),('UserName',wintypes.LPWSTR)]


def library():
    if os.name != 'nt':raise OSError('O armazenamento protegido exige Windows.')
    api=ctypes.WinDLL('Advapi32.dll',use_last_error=True)
    api.CredWriteW.argtypes=[ctypes.POINTER(Credential),wintypes.DWORD]
    api.CredWriteW.restype=wintypes.BOOL
    api.CredReadW.argtypes=[wintypes.LPCWSTR,wintypes.DWORD,wintypes.DWORD,ctypes.POINTER(ctypes.POINTER(Credential))]
    api.CredReadW.restype=wintypes.BOOL
    api.CredDeleteW.argtypes=[wintypes.LPCWSTR,wintypes.DWORD,wintypes.DWORD]
    api.CredDeleteW.restype=wintypes.BOOL
    api.CredFree.argtypes=[ctypes.c_void_p]
    api.CredFree.restype=None
    return api


def load(target=TARGET):
    api=library();pointer=ctypes.POINTER(Credential)()
    if not api.CredReadW(target,1,0,ctypes.byref(pointer)):
        code=ctypes.get_last_error()
        if code==1168:return None
        raise ctypes.WinError(code)
    try:return ctypes.string_at(pointer.contents.CredentialBlob,pointer.contents.CredentialBlobSize).decode('utf-8')
    finally:api.CredFree(pointer)


def save(key,target=TARGET):
    data=key.encode('utf-8')
    if not data or len(data)>2560:raise ValueError('Tamanho de chave inválido.')
    buffer=(ctypes.c_ubyte*len(data)).from_buffer_copy(data)
    item=Credential(Type=1,TargetName=target,Comment='Duo Assistente Gemini',
                    CredentialBlobSize=len(data),CredentialBlob=buffer,Persist=2,UserName='Gemini API')
    try:
        if not library().CredWriteW(ctypes.byref(item),0):raise ctypes.WinError(ctypes.get_last_error())
    finally:ctypes.memset(buffer,0,len(data))


def forget(target=TARGET):
    if not library().CredDeleteW(target,1,0):
        code=ctypes.get_last_error()
        if code!=1168:raise ctypes.WinError(code)
