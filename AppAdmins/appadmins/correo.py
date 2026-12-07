"""Envío del código de acceso (ADR-0008, ADR-0010).

Proveedor intercambiable: en local, `ConsolaSender` escribe el código en el log del servidor;
`GraphSender` (Microsoft Graph) llega cuando TI entregue el registro de Entra.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Protocol

log = logging.getLogger("appadmins.correo")


@dataclass(frozen=True)
class MensajeCodigo:
    para: str
    nombre: str
    codigo: str
    fecha: str
    ip: str
    minutos: int


class EmailSender(Protocol):
    def enviar_codigo(self, m: MensajeCodigo) -> None: ...


def cuerpo(m: MensajeCodigo) -> str:
    return (
        f"Hola {m.nombre}:\n\n"
        f"Tu código para entrar a AppAdmins es: {m.codigo}\n"
        f"Vence en {m.minutos} minutos y sirve una sola vez.\n\n"
        f"Solicitado el {m.fecha} (UTC) desde la IP {m.ip}.\n"
        "Si no fuiste tú, avisa al Jefe de Customer Success.\n"
    )


class ConsolaSender:
    """Solo desarrollo y pruebas: nunca se habilita en producción (config.py lo impide)."""

    def enviar_codigo(self, m: MensajeCodigo) -> None:
        log.warning("[SOLO DESARROLLO] Código para %s <%s>: %s", m.nombre, m.para, m.codigo)


class MemoriaSender:
    """Para pruebas: guarda los mensajes enviados."""

    def __init__(self) -> None:
        self.enviados: list[MensajeCodigo] = []

    def enviar_codigo(self, m: MensajeCodigo) -> None:
        self.enviados.append(m)


def crear(nombre: str) -> EmailSender:
    if nombre == "consola":
        return ConsolaSender()
    if nombre == "memoria":
        return MemoriaSender()
    if nombre == "graph":
        raise NotImplementedError("El envío con Microsoft Graph se implementa en la iteración 4 (ADR-0010).")
    raise ValueError(f"Proveedor de correo desconocido: {nombre}")
