# ADR-0003 — Usar SQLite como base de datos

- **Estado**: Reemplazado por [ADR-0013](0013-planes-en-sharepoint-y-sqlite-solo-gestion.md)
- **Fecha**: 2026-11-25
- **Fecha de cambio de estado**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo)
- **Origen en la guía**: `01-Comun-Transversal.md` §4 · doc. base §9

## Contexto
App interna en red accesible por VPN, con decenas de usuarios concurrentes como máximo. Se requiere persistencia liviana para: usuarios, roles, permisos, estado de cada dashboard, planes de mejora, historial y bitácora de auditoría.

## Opciones consideradas
1. **SQLite** — Pros: un archivo, sin servidor; respaldo = copia del archivo; suficiente para la concurrencia esperada con modo WAL. Contras: un solo escritor a la vez; no apto para múltiples instancias de la app.
2. **PostgreSQL** — Pros: robusto, multiusuario real. Contras: instalar, administrar y respaldar un servidor adicional.
3. **SQL Server** — Pros: posible instancia corporativa existente. Contras: mayor complejidad y licenciamiento.

## Decisión
**SQLite** con `journal_mode=WAL`, `foreign_keys=ON` y `busy_timeout`. Migraciones de esquema versionadas en el repositorio. El acceso a datos se aísla en una capa de repositorios para permitir migrar a PostgreSQL sin tocar la lógica de negocio.

## Consecuencias
- **Positivas**: cero infraestructura adicional; despliegue simple.
- **Negativas / costos**: una sola instancia de la app (sin escalado horizontal).
- **Riesgos y mitigación**: pérdida del archivo → respaldo diario con la API de backup de SQLite (copia consistente en caliente), retención definida y prueba periódica de restauración. El archivo `.db` queda fuera del control de versiones y fuera de la carpeta pública.

## Cumplimiento / verificación
Configuración PRAGMA verificada al iniciar la app; script de respaldo documentado en README.

## Referencias
- `01-Comun-Transversal.md` §4, §12
