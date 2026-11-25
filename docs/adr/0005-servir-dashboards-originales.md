# ADR-0005 — Flask sirve los dashboards HTML originales, sin modificar su apariencia

- **Estado**: Reemplazado por [ADR-0011](0011-dos-aplicaciones-tecnicos-y-admins.md)
- **Fecha**: 2026-11-25
- **Fecha de cambio de estado**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo)
- **Origen en la guía**: `02-App-Web.md` §2 — Framework y modelo de renderizado

## Contexto
Los tableros de `Documentacion/` son HTML autocontenidos en JavaScript puro (gráficas SVG propias, sin frameworks) y deben verse y comportarse **exactamente** igual. Hoy guardan todo en `localStorage`. El usuario decidió que Python + Flask los sirvan con rutas protegidas.

## Opciones consideradas
1. **Servir los HTML originales tras el login (MPA)** — Pros: fidelidad visual total; sin reescritura. Contras: la persistencia y los permisos se integran por fuera del código del tablero (ver ADR-0006).
2. **Reescribir en una app unificada** — Pros: modelo único. Contras: riesgo de diferencias visuales; rechazado por el usuario.

## Decisión
- Los HTML viven en una carpeta **no pública** del backend y solo se entregan a sesiones autenticadas con permiso de ver ese tablero.
- Rutas: `/login`, `/` (inicio con los tableros permitidos), `/tableros/esc`, `/tableros/ses`, `/tableros/control`, `/admin/...` (usuarios y permisos).
- El contenido visual de cada HTML no se modifica. La integración con el backend se hace según ADR-0006.
- Cabeceras de seguridad: `Content-Security-Policy` compatible con los scripts inline de los tableros (con nonce o hash), `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security` cuando corra con TLS, `Cache-Control: no-store` en vistas autenticadas.

## Consecuencias
- **Positivas**: tableros idénticos a los aprobados; las nuevas versiones del HTML se publican reemplazando el archivo.
- **Negativas / costos**: cada versión nueva de un tablero debe probarse contra el puente de integración (ADR-0006).

## Cumplimiento / verificación
Prueba de regresión visual: captura del tablero servido vs. el original con los mismos datos.

## Referencias
- `02-App-Web.md` §2, §3.10
