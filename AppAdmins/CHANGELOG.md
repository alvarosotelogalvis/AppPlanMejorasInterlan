# Cambios de AppAdmins

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versiones: SemVer, tags `admins-vX.Y.Z` (ADR-0009).

## [0.3.0] - sin publicar
### Agregado
- Lectura de los PlanM de la carpeta de planes (`APPADMINS_CARPETA_PLANES`), con validación del formato y de la firma de integridad; los archivos con error se informan y no se usan.
- El Jefe crea los clientes desde la carpeta y asigna el equipo de cada solución; las soluciones se importan como plataformas con los planes del PlanM más reciente.
- Sincronización con un PlanM nuevo: planes nuevos, decisiones del cliente elegidas por el administrador de la plataforma con referencia del acta, textos actualizados opcionales; aplicados en consola y planes retirados se informan. El seguimiento no se modifica.
- Tarjeta «Planes de los ingenieros (PlanM)» en «Datos y equipo», en lugar de la carga manual del JSON del dashboard de assessment.
- Importación de soluciones nuevas de un cliente existente.

## [0.2.0] - sin publicar
### Agregado
- Vista Control de planes de mejora, genérica y sin datos de clientes, servida por Flask para cada cliente, con las 11 vistas (portafolio, plataformas, planes, revisiones, tablero, cronograma, bitácora, dedicación, informe de jefatura, datos y guía).
- Lista de clientes según el alcance del usuario.
- API de la vista Control con alcance por plataforma asignada, ETag y bitácora de cada cambio con los valores de antes y después.
- Reglas por rol de la vista comprobadas en el servidor, incluida la separación de funciones y las transiciones de estado; el Auditor es de solo lectura.
- Comando `cargar-demo` con un cliente y un equipo ficticios.
### Cambiado
- Los nombres de los usuarios son únicos: identifican a las personas en las asignaciones de la vista.

## [0.1.0] - sin publicar
### Agregado
- Aplicación Flask con configuración por variables de entorno; producción no arranca sin claves ni con el envío de códigos por consola.
- Base SQLite con roles (Jefe de Customer Success, CSM, Analista, Administrador de la plataforma, Auditor), permisos por rol con excepciones por usuario y bitácora que no se puede modificar ni borrar (ADR-0016, ADR-0031).
- Login con usuario y código de 6 caracteres por correo: vigencia de 5 minutos, un solo uso, 5 intentos, bloqueo progresivo, límites de envío por usuario e IP y mismo mensaje exista o no el usuario (ADR-0008). En desarrollo el código aparece en la consola.
- Sesión con cookie segura, vencimiento por inactividad y duración máxima, CSRF en las escrituras, cabeceras de seguridad y `X-Correlation-Id`.
- Comandos `init-db` y `crear-usuario`, y `servir.py` con Waitress.
