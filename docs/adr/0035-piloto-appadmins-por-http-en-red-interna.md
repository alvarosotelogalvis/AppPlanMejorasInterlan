# ADR-0035 — Piloto de AppAdmins por HTTP en la red interna; HTTPS y nombre DNS al final

- **Estado**: Aceptado (temporal)
- **Fecha**: 2026-12-09
- **Decisores**: Usuario (Alvaro Sotelo)
- **Reemplaza a**: —
- **Relacionado con**: ADR-0002, ADR-0008, ADR-0033
- **Origen en la guía**: `07-ADR-Decisiones-Arquitectura.md` §4

## Contexto
ADR-0002 y ADR-0033 ponen AppAdmins detrás de un reverse proxy con TLS. Para eso hacen falta un nombre DNS interno, un certificado y configurar IIS con TI. Mientras tanto, la app ya funciona en el servidor con Microsoft Graph (código por correo y lectura de la carpeta de planes en SharePoint), pero solo se puede abrir desde el propio servidor por Escritorio remoto. El usuario quiere usarla con el equipo antes de tener el nombre y el certificado. El servidor está en la red interna de Interlan y no se publica a internet.

## Decisión
- Durante el piloto, Waitress escucha directamente en la red interna **por HTTP** (`APPADMINS_HOST=0.0.0.0`, puerto 8080), sin reverse proxy ni nombre DNS. El equipo entra con la IP o el nombre del servidor.
- Como no hay HTTPS, la cookie de sesión se permite sin la marca `Secure` con `APPADMINS_COOKIE_SEGURA=0`. Todo lo demás sigue en modo producción (`APPADMINS_ENTORNO=produccion`, claves obligatorias, correo por Graph).
- Para reducir el riesgo:
  - el firewall de Windows abre el puerto solo para la red de los equipos de Interlan;
  - las sesiones son más cortas (por ejemplo 15 minutos sin uso y 8 horas como máximo);
  - las llamadas a Microsoft Graph siguen siendo HTTPS.
- **HTTPS y el nombre DNS se configuran al final**, cuando todo funcione como en producción, y en todo caso **antes** de abrir la app a más personas o a otras redes. En ese momento se vuelve a ADR-0002/ADR-0033: reverse proxy con TLS, `APPADMINS_DETRAS_DE_PROXY=1` y cookie segura.

## Alternativas consideradas
- **Esperar el nombre DNS y el certificado**: más seguro, pero retrasa el uso por parte del equipo.
- **Certificado autofirmado**: cifra el tráfico, pero cada navegador muestra una advertencia y hay que distribuir el certificado.

## Consecuencias
- **Positivas**: el equipo puede usar la app sin esperar a TI; no hay que instalar IIS, ARR ni certificados todavía.
- **Negativas / costos**: dentro de la red interna el tráfico va sin cifrar. Un equipo de esa red que capture tráfico podría ver el código de acceso al escribirlo, la cookie de sesión (y usarla mientras siga vigente) y los planes de los clientes que se muestran. Es aceptable para un piloto con pocos usuarios en una red controlada, no como estado final.

## Cumplimiento / verificación
- `config.py`: en producción la cookie es segura por defecto y solo deja de serlo con `APPADMINS_COOKIE_SEGURA=0` explícito.
- Cierre: al pasar a HTTPS se elimina `APPADMINS_COOKIE_SEGURA=0` de la configuración del servidor y este ADR pasa a «Reemplazado».
