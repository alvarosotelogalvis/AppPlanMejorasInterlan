# Cambios de AppAdmins

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versiones: SemVer, tags `admins-vX.Y.Z` (ADR-0009).

## [0.1.0] - sin publicar
### Agregado
- Aplicación Flask con configuración por variables de entorno; producción no arranca sin claves ni con el envío de códigos por consola.
- Base SQLite con roles (Jefe de Customer Success, CSM, Analista, Administrador de la plataforma, Auditor), permisos por rol con excepciones por usuario y bitácora que no se puede modificar ni borrar (ADR-0016, ADR-0031).
- Login con usuario y código de 6 caracteres por correo: vigencia de 5 minutos, un solo uso, 5 intentos, bloqueo progresivo, límites de envío por usuario e IP y mismo mensaje exista o no el usuario (ADR-0008). En desarrollo el código aparece en la consola.
- Sesión con cookie segura, vencimiento por inactividad y duración máxima, CSRF en las escrituras, cabeceras de seguridad y `X-Correlation-Id`.
- Comandos `init-db` y `crear-usuario`, y `servir.py` con Waitress.
