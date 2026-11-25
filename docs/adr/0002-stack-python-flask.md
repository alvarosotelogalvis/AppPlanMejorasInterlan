# ADR-0002 — Usar Python 3.11 + Flask 3.1 como backend

- **Estado**: Aceptado
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo); propuesta de opciones por agente de IA
- **Origen en la guía**: `01-Comun-Transversal.md` §1 · `03-API-Backend.md` §2

## Contexto
La app debe servir, detrás de VPN y con rutas protegidas, los dashboards HTML de `Documentacion/` (ESC, SES y Control de Planes) y reemplazar su persistencia en `localStorage` por una persistencia central con usuarios, roles y permisos. El entorno de trabajo disponible hoy es Python 3.11.9 con Flask 3.1.3, pyotp 2.9, qrcode 8.2, argon2-cffi 25.1.

## Opciones consideradas
1. **Python + Flask** — Pros: disponible ya en el entorno del equipo; liviano; servir estáticos + API REST en un solo proceso; ecosistema TOTP maduro (pyotp). Contras: sin validación/OpenAPI integrados (se agregan con librerías).
2. **Node.js + Fastify** — Pros: mismo lenguaje que los dashboards. Contras: no disponible/no preferido por el equipo hoy.
3. **Python + FastAPI** — Pros: validación y OpenAPI nativos. Contras: el equipo trabaja con Flask.

## Decisión
Backend en **Python 3.11 + Flask 3.1** (WSGI), organizado con blueprints. API REST versionada en `/api/v1`. Servidor de producción WSGI (Waitress en Windows / Gunicorn en Linux) detrás de un reverse proxy con TLS.

## Consecuencias
- **Positivas**: arranque inmediato con lo instalado; un solo despliegue para vistas y API.
- **Negativas / costos**: validación de entradas y documentación OpenAPI deben agregarse explícitamente (p. ej. esquemas con marshmallow/pydantic + spec OpenAPI).
- **Riesgos y mitigación**: el servidor de desarrollo de Flask no se usa en producción.

## Cumplimiento / verificación
`requirements.txt` con versiones fijadas; revisión en PR.

## Referencias
- `03-API-Backend.md` §2, §12
