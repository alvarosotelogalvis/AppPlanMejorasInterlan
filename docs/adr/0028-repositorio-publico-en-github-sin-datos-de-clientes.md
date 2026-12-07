# ADR-0028 — Repositorio público en GitHub, sin datos de clientes

- **Estado**: Aceptado
- **Fecha**: 2026-11-30
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0012](0012-monorepo-apptecnicos-y-appadmins.md), solo en un punto: `Documentacion/` no se versiona.
- **Relacionado con**: ADR-0009, ADR-0012, ADR-0024, ADR-0026
- **Origen en la guía**: `01-Comun-Transversal.md` §7 (control de versiones) · `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
- El monorepo (ADR-0012) se publica en GitHub: `github.com/alvarosotelogalvis/AppPlanMejorasInterlan`.
- Por ahora el repositorio es **público**, así que no puede contener información real de clientes.
- Antes del primer push había nombres de un cliente en el código, los ADR y 10 de los 40 commits. No había datos de assessments, pero sí quedaba claro quién era el cliente:
  - en las listas que bloquean datos de clientes;
  - en ejemplos de nombres de archivo;
  - en los nombres de las vistas de referencia.

## Decisión
- **Nada de clientes en el repositorio**:
  - ni nombres, siglas ni dominios;
  - ni vistas de referencia, plantillas de cliente o planes publicados.
  - En los ejemplos se usan nombres ficticios: `ACME` y "Distribuidora de Bogotá".
- **`Documentacion/` no se versiona** (`.gitignore`). Queda en el equipo del responsable o en SharePoint.
- **Historial reescrito antes del primer push**:
  - se usó `git filter-repo --replace-text` para cambiar el nombre del cliente en todos los commits y mensajes;
  - el historial original quedó en un bundle local, fuera del repositorio.
- **Excepción a la regla de no editar ADR aceptados**:
  - en los ADR 0006, 0011, 0014, 0017, 0018, 0022 y 0024 y en el índice, solo se cambió el nombre del cliente por `ACME`;
  - las decisiones no cambiaron.
- **Lista de términos de clientes local**:
  - las verificaciones de `build.py`, `validar_plantillas.py` y de las pruebas E2E leen `shared/marcadores-clientes.local.txt`, que no se versiona (`*.local.txt`);
  - el formato está en `shared/marcadores-clientes.example.txt`;
  - si el archivo no existe, avisan y solo revisan los términos genéricos.
- **Autor de los commits**: se mantiene el correo de Interlan, por decisión del usuario.
- **Sin CI/CD por ahora**. Los hooks locales (ADR-0009) y las pruebas siguen siendo obligatorios antes de cada commit.
- **Protección de `main`**: se configura a mano en GitHub (Settings → Branches): sin push directo ni force-push y con pull request para unir ramas.

## Alternativas consideradas
- **Historial nuevo con un solo commit**: se descartó para conservar el detalle de los 40 commits.
- **Dejar los ADR con el nombre del cliente fuera del repositorio**: se descartó para que los ADR sigan completos.
- **Quitar la verificación de términos de clientes**: se descartó; es la barrera que evita subir datos reales.
- **Repositorio privado**: es preferible y, si se cambia más adelante, esta decisión se mantiene igual.

## Consecuencias
- **Positivas**:
  - el código y la historia se pueden compartir sin exponer clientes;
  - la verificación de datos de clientes sigue funcionando en cada equipo que tenga la lista local.
- **Negativas / costos**:
  - quien clone el repositorio debe crear su lista local para tener la verificación completa;
  - los commits anteriores a la reescritura tienen otros identificadores (hash) que los del bundle original.
- **Riesgo**: alguien puede agregar datos de clientes a mano. Mitigación:
  - `.gitignore` excluye `Documentacion/` y `*.local.txt`;
  - las plantillas de cliente se guardan fuera del repositorio (ADR-0026);
  - antes de cada push se revisa el diff.

## Cumplimiento / verificación
- `git grep` sobre todos los commits sin resultados para los términos de la lista local.
- `validar_plantillas.py`, `build.py` y `test_build.py` (detecta un término de la lista) sin errores.
