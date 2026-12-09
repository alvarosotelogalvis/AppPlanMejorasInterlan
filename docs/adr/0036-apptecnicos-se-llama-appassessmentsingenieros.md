# ADR-0036 — La app de los ingenieros se llama AppAssessmentsIngenieros

- **Estado**: Aceptado
- **Fecha**: 2026-12-09
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: [ADR-0021](0021-nombre-html-apptecnicos-con-version.md) (solo el nombre)
- **Relacionado con**: [ADR-0014](0014-contrato-archivo-plan-de-mejora.md), [ADR-0019](0019-apptecnicos-construccion-y-distribucion.md)
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4 (cambio de decisión)

## Contexto
La app que usan los ingenieros para hacer el assessment con el cliente se distribuía como `AppPlanesDeMejora_v<versión>.html`. El usuario quiere que el nombre diga lo que hace: **AppAssessmentsIngenieros**.

## Decisión
- La construcción genera **`AppTecnicos/dist/AppAssessmentsIngenieros_v<MAYOR.MENOR.PARCHE>.html`**. El resto de ADR-0021 sigue igual (versión en el nombre, una sola fuente `AppTecnicos/VERSION`, borrar el archivo anterior).
- La interfaz y `generadoPor.app` de cada plan guardado dicen `AppAssessmentsIngenieros`.
- El esquema `plan-publicado.schema.json` acepta en `generadoPor.app` los dos nombres, para que AppAdmins siga leyendo los PlanM guardados con la v1.0.0.
- La carpeta del código (`AppTecnicos/`) y los tags (`tecnicos-vX.Y.Z`) no cambian.

## Consecuencias
- **Positivas**: el nombre explica el uso; los planes anteriores siguen siendo válidos.
- **Negativas / costos**: los ingenieros deben borrar `AppPlanesDeMejora_v1.0.0.html`; los datos en el navegador se conservan como en cualquier cambio de versión (ADR-0021).
