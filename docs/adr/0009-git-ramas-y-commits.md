# ADR-0009 — Repositorio git local con GitHub Flow, Conventional Commits y versionado semántico

- **Estado**: Aceptado
- **Fecha**: 2026-11-25
- **Decisores**: Usuario (Alvaro Sotelo) delegó la elección del modelo "más adecuado"; propuesto por agente de IA
- **Origen en la guía**: `01-Comun-Transversal.md` §7 y §7.1 · doc. base §25

## Contexto
El código vive en `App/`, versionado en un repositorio git **local** (sin remoto por ahora). La app es interna, tiene una sola versión "viva" en un servidor y la trabaja un equipo pequeño apoyado por agentes de IA.

## Opciones consideradas
1. **GitHub Flow** (`main` + ramas cortas `feature/*`, `fix/*`…) — Pros: simple; encaja con una sola versión en producción. Contras: requiere disciplina de mantener `main` siempre desplegable.
2. **Git Flow** (`develop`, `release/*`, `hotfix/*`) — Pros: releases programados y varias versiones en paralelo. Contras: sobrecarga innecesaria para una app interna con una sola versión.
3. **Trunk-Based** — Contras: exige CI/CD maduro y feature flags que aún no existen.

## Decisión
- **Modelo**: GitHub Flow. `main` siempre estable y desplegable; no se trabaja directamente sobre `main`.
- **Ramas** (cortas, desde `main`, en minúsculas y kebab-case):
  - `feature/<tema>` — funcionalidad nueva (ej. `feature/login-otp-correo`)
  - `fix/<tema>` — corrección
  - `hotfix/<tema>` — corrección urgente de lo que está en producción (desde el tag desplegado)
  - `docs/<tema>`, `chore/<tema>`, `refactor/<tema>`, `test/<tema>`
- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/) en español: `tipo(ámbito): descripción en imperativo`. Tipos: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `build`, `perf`, `security`. Ejemplo: `feat(auth): enviar código de acceso por correo`. `BREAKING CHANGE:` en el pie cuando aplique.
- **Integración local**: antes de integrar, la rama se actualiza con `main` y deben pasar pruebas y linters; se integra con `git merge --no-ff` (queda registro de la rama) y se borra la rama. Cuando exista un remoto (Azure DevOps/GitHub), el merge pasa a ser por Pull Request con al menos 1 revisor.
- **Versionado**: SemVer con tags anotados `vMAYOR.MENOR.PARCHE` en `main` por cada despliegue; `CHANGELOG.md` alimentado por los commits.
- **Protección local**: hook `pre-commit` (formateo, linter y detección de secretos) y `commit-msg` (valida el formato de Conventional Commits). Nunca `--no-verify` ni `push --force` sobre `main`.
- **Fuera del repositorio** (`.gitignore`): `.env`, la base de datos `*.db`, logs, entornos virtuales y respaldos.

## Consecuencias
- **Positivas**: historial legible; changelog y versiones derivables de los commits; listo para migrar a un remoto con PR.
- **Negativas / costos**: sin remoto no hay revisión por PR ni respaldo del repositorio → **se recomienda crear un remoto corporativo pronto**.
- **Riesgos y mitigación**: el proyecto está dentro de OneDrive; la sincronización de `.git` y de la base SQLite puede corromperlos por bloqueos de archivo. Mitigación: mover el repositorio fuera de OneDrive o excluirlo de la sincronización, y la base de datos de producción vive en el servidor, nunca en OneDrive.

## Cumplimiento / verificación
Hooks `commit-msg` y `pre-commit` activos; revisión del historial en cada release.

## Referencias
- `01-Comun-Transversal.md` §7.1
