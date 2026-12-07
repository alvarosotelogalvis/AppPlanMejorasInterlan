# ADR-0033 — El servidor de AppAdmins es Windows, con Waitress

- **Estado**: Aceptado
- **Fecha**: 2026-12-07
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: —
- **Relacionado con**: ADR-0002, ADR-0010, ADR-0032
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
ADR-0002 dejó abierto el sistema operativo del servidor: Waitress en Windows o Gunicorn en Linux. ADR-0032 guarda el secreto de la aplicación de Entra en el Administrador de credenciales de Windows, lo que supone un servidor Windows.

## Decisión
- AppAdmins corre en un **servidor Windows**, con **Waitress** (`AppAdmins/servir.py`) detrás de un reverse proxy con TLS (ADR-0002).
- El servicio se ejecuta con una **cuenta de Windows dedicada**. Con esa misma cuenta se guarda el secreto de Graph (`flask --app appadmins guardar-secreto-graph`, ADR-0032).
- Gunicorn queda descartado.

## Pendiente
- El reverse proxy con TLS (por ejemplo IIS con ARR) y cómo se registra Waitress como servicio de Windows se definen con TI al recibir el servidor.

## Alternativas consideradas
- **Linux con Gunicorn**: obligaría a guardar el secreto en otro almacén (variables de entorno o un gestor de secretos), en lugar del Administrador de credenciales de Windows.

## Consecuencias
- **Positivas**: el secreto queda protegido por Windows y ligado a la cuenta del servicio; el equipo ya administra servidores Windows.
- **Negativas / costos**: la cuenta del servicio debe tener perfil de usuario cargado para leer sus credenciales; hay que documentar la renovación del secreto en esa cuenta.

## Cumplimiento / verificación
- `test_graph.py` lee una credencial real del Administrador de credenciales en Windows.
- `servir.py` arranca AppAdmins con Waitress.
