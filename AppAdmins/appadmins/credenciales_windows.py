"""Secretos en el Administrador de credenciales de Windows (ADR-0032).

Credenciales genéricas leídas con la API de Windows (advapi32), sin dependencias.
Cada credencial pertenece a la cuenta de Windows que la guardó: hay que guardarla con la
misma cuenta que ejecuta el servicio de AppAdmins (comando `flask guardar-secreto-graph`).
"""
from __future__ import annotations

import ctypes
import sys
from ctypes import wintypes

CRED_TYPE_GENERIC = 1
CRED_PERSIST_LOCAL_MACHINE = 2
ERROR_NOT_FOUND = 1168


class SecretoNoDisponible(RuntimeError):
    pass


if sys.platform == "win32":
    class _FILETIME(ctypes.Structure):
        _fields_ = [("dwLowDateTime", wintypes.DWORD), ("dwHighDateTime", wintypes.DWORD)]

    class _CREDENTIAL(ctypes.Structure):
        _fields_ = [
            ("Flags", wintypes.DWORD), ("Type", wintypes.DWORD), ("TargetName", wintypes.LPWSTR),
            ("Comment", wintypes.LPWSTR), ("LastWritten", _FILETIME), ("CredentialBlobSize", wintypes.DWORD),
            ("CredentialBlob", ctypes.POINTER(ctypes.c_ubyte)), ("Persist", wintypes.DWORD),
            ("AttributeCount", wintypes.DWORD), ("Attributes", ctypes.c_void_p), ("TargetAlias", wintypes.LPWSTR),
            ("UserName", wintypes.LPWSTR),
        ]

    _advapi = ctypes.WinDLL("advapi32", use_last_error=True)
    _CredReadW = _advapi.CredReadW
    _CredReadW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD, ctypes.POINTER(ctypes.POINTER(_CREDENTIAL))]
    _CredReadW.restype = wintypes.BOOL
    _CredWriteW = _advapi.CredWriteW
    _CredWriteW.argtypes = [ctypes.POINTER(_CREDENTIAL), wintypes.DWORD]
    _CredWriteW.restype = wintypes.BOOL
    _CredDeleteW = _advapi.CredDeleteW
    _CredDeleteW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD]
    _CredDeleteW.restype = wintypes.BOOL
    _CredFree = _advapi.CredFree
    _CredFree.argtypes = [ctypes.c_void_p]


def disponible() -> bool:
    return sys.platform == "win32"


def leer(destino: str) -> str:
    """Contraseña de la credencial genérica `destino` (por ejemplo «AppAdmins/Graph»)."""
    if not disponible():
        raise SecretoNoDisponible("El Administrador de credenciales solo existe en Windows.")
    p = ctypes.POINTER(_CREDENTIAL)()
    if not _CredReadW(destino, CRED_TYPE_GENERIC, 0, ctypes.byref(p)):
        err = ctypes.get_last_error()
        if err == ERROR_NOT_FOUND:
            raise SecretoNoDisponible(
                f"No existe la credencial «{destino}» para esta cuenta de Windows. "
                "Guárdala con la cuenta que ejecuta AppAdmins: flask --app appadmins guardar-secreto-graph")
        raise SecretoNoDisponible(f"No se pudo leer la credencial «{destino}» (error {err}).")
    try:
        crudo = ctypes.string_at(p.contents.CredentialBlob, p.contents.CredentialBlobSize)
    finally:
        _CredFree(p)
    # cmdkey y este módulo guardan UTF-16LE; otras herramientas pueden guardar UTF-8.
    if len(crudo) % 2 == 0:
        try:
            texto = crudo.decode("utf-16-le")
            if texto.isprintable():
                return texto
        except UnicodeDecodeError:
            pass
    return crudo.decode("utf-8")


def guardar(destino: str, usuario: str, secreto: str) -> None:
    if not disponible():
        raise SecretoNoDisponible("El Administrador de credenciales solo existe en Windows.")
    blob = secreto.encode("utf-16-le")
    buf = (ctypes.c_ubyte * len(blob)).from_buffer_copy(blob)
    c = _CREDENTIAL()
    c.Type = CRED_TYPE_GENERIC
    c.TargetName = destino
    c.UserName = usuario
    c.CredentialBlobSize = len(blob)
    c.CredentialBlob = ctypes.cast(buf, ctypes.POINTER(ctypes.c_ubyte))
    c.Persist = CRED_PERSIST_LOCAL_MACHINE
    if not _CredWriteW(ctypes.byref(c), 0):
        raise SecretoNoDisponible(f"No se pudo guardar la credencial (error {ctypes.get_last_error()}).")


def borrar(destino: str) -> None:
    if disponible():
        _CredDeleteW(destino, CRED_TYPE_GENERIC, 0)
