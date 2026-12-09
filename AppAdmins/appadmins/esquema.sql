-- Esquema de AppAdmins (ADR-0013, ADR-0016, ADR-0031, ADR-0038). Versión 2.
-- Fechas en UTC, formato ISO 8601 (AAAA-MM-DDTHH:MM:SSZ).

CREATE TABLE IF NOT EXISTS esquema_version (
  version INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rol (
  clave  TEXT PRIMARY KEY,
  nombre TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS permiso (
  clave       TEXT PRIMARY KEY,
  descripcion TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rol_permiso (
  rol     TEXT NOT NULL REFERENCES rol(clave),
  permiso TEXT NOT NULL REFERENCES permiso(clave),
  PRIMARY KEY (rol, permiso)
);

CREATE TABLE IF NOT EXISTS usuario (
  id                  TEXT PRIMARY KEY,            -- opaco (no secuencial)
  usuario             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nombre              TEXT NOT NULL,
  correo              TEXT NOT NULL,
  rol                 TEXT NOT NULL REFERENCES rol(clave),
  activo              INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  fallos_consecutivos INTEGER NOT NULL DEFAULT 0,  -- códigos invalidados por intentos
  bloqueado_hasta     TEXT,
  creado              TEXT NOT NULL,
  actualizado         TEXT NOT NULL
);

-- Excepciones por usuario: conceder (1) o revocar (0). Revocar prevalece (ADR-0016).
CREATE TABLE IF NOT EXISTS usuario_permiso (
  usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  permiso    TEXT NOT NULL REFERENCES permiso(clave),
  conceder   INTEGER NOT NULL CHECK (conceder IN (0, 1)),
  PRIMARY KEY (usuario_id, permiso)
);

-- Solo el hash del código (HMAC-SHA256), nunca el código en claro (ADR-0008).
CREATE TABLE IF NOT EXISTS codigo_acceso (
  id         TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  hash       TEXT NOT NULL,
  creado     TEXT NOT NULL,
  expira     TEXT NOT NULL,
  intentos   INTEGER NOT NULL DEFAULT 0,
  estado     TEXT NOT NULL DEFAULT 'vigente' CHECK (estado IN ('vigente', 'usado', 'reemplazado', 'agotado', 'vencido'))
);
CREATE INDEX IF NOT EXISTS ix_codigo_usuario ON codigo_acceso (usuario_id, estado);

-- Solicitudes de código, para limitar envíos por usuario y por IP.
CREATE TABLE IF NOT EXISTS solicitud_codigo (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ts         TEXT NOT NULL,
  ip         TEXT NOT NULL,
  usuario_id TEXT                                -- NULL si el usuario no existe
);
CREATE INDEX IF NOT EXISTS ix_solicitud_ip ON solicitud_codigo (ip, ts);
CREATE INDEX IF NOT EXISTS ix_solicitud_usuario ON solicitud_codigo (usuario_id, ts);

-- Bitácora de auditoría: solo se agregan filas.
CREATE TABLE IF NOT EXISTS bitacora (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ts          TEXT NOT NULL,
  usuario_id  TEXT,
  usuario     TEXT,
  accion      TEXT NOT NULL,
  ref         TEXT,
  detalle     TEXT,                              -- JSON
  ip          TEXT,
  correlacion TEXT
);
CREATE INDEX IF NOT EXISTS ix_bitacora_ts ON bitacora (ts);

CREATE TRIGGER IF NOT EXISTS bitacora_sin_update BEFORE UPDATE ON bitacora
BEGIN SELECT RAISE(ABORT, 'La bitácora no se modifica.'); END;
CREATE TRIGGER IF NOT EXISTS bitacora_sin_delete BEFORE DELETE ON bitacora
BEGIN SELECT RAISE(ABORT, 'La bitácora no se borra.'); END;

-- Los nombres identifican a las personas en la vista Control (asignaciones por plataforma).
CREATE UNIQUE INDEX IF NOT EXISTS ux_usuario_nombre ON usuario (nombre COLLATE NOCASE);

-- Clientes del portafolio (ADR-0031). `rev` sube con cada cambio de su control.
CREATE TABLE IF NOT EXISTS cliente (
  id     TEXT PRIMARY KEY,                       -- minúsculas, números y guiones
  nombre TEXT NOT NULL,
  corto  TEXT NOT NULL,
  rev    INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL
);

-- Documentos de la vista Control por cliente: plataformas, planes, revisiones,
-- actividades, historial de la vista y ajustes (meta/settings).
CREATE TABLE IF NOT EXISTS control_doc (
  cliente_id      TEXT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE,
  coleccion       TEXT NOT NULL CHECK (coleccion IN ('platforms', 'plans', 'reviews', 'acts', 'audit', 'meta')),
  doc_id          TEXT NOT NULL,
  plataforma      TEXT,                          -- para filtrar por alcance
  datos           TEXT NOT NULL,                 -- JSON
  actualizado     TEXT NOT NULL,
  actualizado_por TEXT,
  PRIMARY KEY (cliente_id, coleccion, doc_id)
);
CREATE INDEX IF NOT EXISTS ix_control_plataforma ON control_doc (cliente_id, plataforma);

-- Clientes asignados a cada CSM: solo consulta esos clientes (ADR-0038).
CREATE TABLE IF NOT EXISTS cliente_csm (
  cliente_id TEXT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE,
  usuario_id TEXT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  PRIMARY KEY (cliente_id, usuario_id)
);
CREATE INDEX IF NOT EXISTS ix_cliente_csm_usuario ON cliente_csm (usuario_id);

-- Variantes del nombre del cliente en los PlanM (clave sin tildes ni signos) → cliente.
CREATE TABLE IF NOT EXISTS cliente_alias (
  clave      TEXT PRIMARY KEY,
  cliente_id TEXT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE
);

-- Historial de importaciones y sincronizaciones con los PlanM.
CREATE TABLE IF NOT EXISTS planm_importado (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id  TEXT NOT NULL REFERENCES cliente(id) ON DELETE CASCADE,
  plataforma  TEXT NOT NULL,
  archivo     TEXT NOT NULL,
  hash        TEXT NOT NULL,
  generado_en TEXT NOT NULL,
  importado   TEXT NOT NULL,
  por         TEXT NOT NULL,
  resumen     TEXT                               -- JSON
);
