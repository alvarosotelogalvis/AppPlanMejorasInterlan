# ADR-0038 — AppAdmins con dos roles: Administrador y CSM

- **Estado**: Aceptado
- **Fecha**: 2026-12-09
- **Decisores**: Usuario (Alvaro Sotelo), con el equipo de Customer Success
- **Reemplaza a**: los roles de [ADR-0016](0016-roles-appadmins-solo-verificacion.md), [ADR-0031](0031-appadmins-vista-control-completa-con-edicion.md) (sección Roles) y el rol Administrador de AppAdmins de [ADR-0032](0032-admin-de-appadmins-y-secreto-graph-en-windows.md)
- **Relacionado con**: [ADR-0034](0034-usuario-es-el-correo-corporativo.md)

## Contexto
AppAdmins tenía seis roles: Jefe de Customer Success, CSM, Analista, Administrador de la plataforma, Auditor y Administrador de AppAdmins. El equipo dice que solo dos tipos de persona usan la app:
- quien administra: configura los usuarios y ve todos los assessments;
- las CSM: entran a consultar los assessments y los planes de mejora de sus clientes.

El alcance por plataforma (campos `analyst`, `csm` y `admin` de cada plataforma) obligaba a asignar tres personas por solución al crear un cliente.

## Opciones consideradas
1. **Dos roles; la CSM solo consulta y se asigna por cliente completo** (elegida). Pros: refleja cómo trabaja el equipo; crear un cliente ya no pide equipo. Contras: la CSM no registra revisiones ni dictámenes en la app.
2. **Dos roles; la CSM además registra revisiones y control de calidad**. Contras: mantiene reglas por plataforma que nadie más usaría.
3. **Mantener los seis roles y ocultar los que no se usan**. Contras: la complejidad sigue en reglas, pantallas y pruebas.

## Decisión
- Roles: **Administrador** (todos los permisos: usuarios, bitácora, todos los clientes, todos los cambios en la vista Control, importar y sincronizar PlanM) y **CSM** (`planes.listar`, `planes.cargar`, `datos.exportar`).
- La CSM ve solo los clientes que el Administrador le asigna (tabla `cliente_csm`). Se asignan al crear el cliente desde la carpeta o en **Usuarios**. Su acceso es de solo lectura: el servidor rechaza cualquier escritura suya en la vista Control; puede exportar.
- Los campos `analyst`, `csm` y `admin` de las plataformas se mantienen dentro de los datos, porque la vista Control los usa. Al importar, se llenan con el nombre del Administrador que importa. La vista Control trata al Administrador como la antigua jefatura y a la CSM como consulta.
- Se mantienen las reglas de separación de funciones: quien aplicó un plan no lo verifica, y quien respondió una observación no la cierra. Con un solo Administrador, esos pasos los hace otro Administrador.
- **Migración automática** al iniciar con una base de la versión 1 (`esquema_version` < 2):
  - Jefe y Administrador de AppAdmins pasan a Administrador.
  - Analista, Administrador de la plataforma y Auditor quedan desactivados, con rol CSM, para poder reactivarlos. No se borran.
  - Cada CSM activa queda asignada a los clientes donde era la CSM de alguna plataforma.
  - Cada cambio queda en la bitácora (`usuario.migrado`).

## Consecuencias
- Crear un cliente ya no exige asignar analista, administrador y CSM por solución. La asignación de CSM es opcional.
- Debe quedar al menos un Administrador activo.
- Antes de actualizar el servidor hay que copiar la base de datos, porque la migración no tiene vuelta atrás automática.
- El cuadro "Asignaciones por plataforma" de la vista Control desaparece. La guía de la vista conserva la metodología (analista, administrador de la plataforma y CSM) como descripción del trabajo, no como roles de la app.

## Cumplimiento / verificación
- `AppAdmins/pruebas/test_control.py`: la CSM no escribe y ve solo sus clientes.
- `AppAdmins/pruebas/test_usuarios.py`:
  - asignación de clientes;
  - siempre queda un Administrador activo;
  - migración desde la versión 1.
- `AppAdmins/pruebas/test_e2e.py` y `test_e2e_planm.py`: flujo en Chrome con los dos roles.
