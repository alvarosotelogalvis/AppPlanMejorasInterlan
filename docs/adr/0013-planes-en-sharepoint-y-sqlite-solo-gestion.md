# ADR-0013 — Planes de mejora como archivos JSON en SharePoint; SQLite solo para la gestión de AppAdmins

- **Estado**: Aceptado
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo), según requerimiento del cliente
- **Reemplaza a**: [ADR-0003](0003-base-de-datos-sqlite.md)
- **Relacionado con**: ADR-0011, ADR-0014, ADR-0015
- **Origen en la guía**: `01-Comun-Transversal.md` §4 · `04-App-Escritorio.md` §4

## Contexto
Los técnicos no tienen acceso al servidor, así que los planes no pueden guardarse en una base de datos del servidor. El punto común a técnicos y servidor es una carpeta de SharePoint.

## Opciones consideradas
1. **JSON en SharePoint + SQLite solo para la gestión de AppAdmins** — Pros: accesible para ambos públicos; versionado y autoría de SharePoint; el servidor conserva usuarios, permisos y bitácora. Contras: sin consultas cruzadas entre planes.
2. **Todo en SQLite del servidor (ADR-0003)** — Contras: los técnicos no llegan al servidor.

## Decisión
- **Fuente de verdad de los planes**: archivos JSON (ADR-0014) en la carpeta de SharePoint. Cada publicación es un archivo nuevo; no se editan archivos existentes.
- **SQLite en AppAdmins** solo para: usuarios, roles, permisos y overrides, asignaciones de cliente/solución, códigos de acceso pendientes (hash), bitácora de auditoría (quién cargó/verificó/exportó qué archivo y cuándo). Configuración igual que en ADR-0003 (WAL, foreign keys, respaldos).
- AppAdmins **no copia** los planes a SQLite: los lee de SharePoint al cargarlos (caché en memoria de corta duración).
- AppTecnicos no usa base de datos: su estado de trabajo sigue en el `localStorage` del navegador, como el HTML original.

## Consecuencias
- **Positivas**: arquitectura simple; SharePoint provee versionado, permisos y respaldo de los planes.
- **Negativas / costos**: el trabajo local del técnico vive en su navegador hasta que publica (si borra los datos del navegador, pierde lo no publicado) → la vista SES conserva su exportación JSON de respaldo.
- **Plan de migración**: no hay datos ni código de ADR-0003; no requiere migración.
