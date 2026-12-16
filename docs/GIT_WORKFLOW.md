# Flujo de Trabajo Git y GitHub — Dragon Barber

Guía oficial del equipo (**2 desarrolladores**) para mantener `main` estable, integrar cambios en `dev` sin sobrescribir trabajo y garantizar revisión de código cruzada.

---

## 1. Estrategia de Ramas

| Rama | Propósito | Regla de acceso |
| :--- | :--- | :--- |
| **`main`** | Código estable listo para entrega/producción. | **Protegida.** Solo recibe Pull Requests desde `dev`. |
| **`dev`** | Rama de integración continua del equipo. | **Protegida.** Solo recibe Pull Requests desde ramas `feat/*`, `fix/*`, `docs/*`, `chore/*`. |
| **`feat/<modulo>-<tarea>`** | Nueva funcionalidad (ej. `feat/auth-jwt-login`, `feat/appointments-slots`). | Se crea desde `dev` actualizada y se elimina tras hacer merge del PR. |
| **`fix/<descripcion>`** | Corrección de errores (ej. `fix/slots-overlap-check`). | Se crea desde `dev` (o `main` si es hotfix urgente). |
| **`docs/<descripcion>`** | Cambios de documentación. | Se crea desde `dev`. |
| **`chore/<descripcion>`** | Configuración, dependencias, tooling. | Se crea desde `dev`. |

---

## 2. Configuración Inicial en GitHub (`https://github.com/new`)

1. Crear un repositorio vacío en `https://github.com/new` llamado `dragon-barber` (**sin** marcar README, `.gitignore` ni licencia).
2. Conectar el repositorio local y subir `main` y `dev`:
   ```bash
   git remote add origin <URL_DEL_REPO>
   git push -u origin main dev
   ```
3. **Invitar colaborador:** Ir a `Settings -> Collaborators -> Add people` y agregar a **Juan José Tejada**.
4. **Proteger ramas (`Settings -> Branches -> Add branch protection rule`):**
   - Regla para `main`:
     - Activar **Require a pull request before merging** (`Required approvals: 1`).
     - Activar **Do not allow bypassing the above settings** (recomendado si ambos desean respetar el flujo PR).
   - Regla para `dev`:
     - Activar **Require a pull request before merging** (`Required approvals: 1`) para asegurar code review cruzado entre ambos en cada feature.

---

## 3. Convención de Commits (Conventional Commits)

Formato: `<tipo>(<alcance-opcional>): <descripción breve en imperativo>`

- `feat:` nueva funcionalidad (`feat(auth): add refresh token rotation`)
- `fix:` corrección de bug (`fix(appointments): prevent overlapping slots`)
- `chore:` mantenimiento o configuración (`chore: update gitignore for env files`)
- `docs:` documentación (`docs: add architecture and database model`)
- `refactor:` reestructuración sin cambiar comportamiento (`refactor(services): extract price formatter`)

---

## 4. Ciclo Diario de Trabajo

```bash
# 1. Actualizar dev antes de empezar una tarea
git checkout dev
git pull origin dev

# 2. Crear rama de trabajo
git checkout -b feat/services-crud

# 3. Trabajar, verificar lint/build y commitear cambios atómicos
git add .
git commit -m "feat(services): add service catalog CRUD endpoints"

# 4. Subir rama y abrir Pull Request hacia dev en GitHub
git push -u origin feat/services-crud
```

5. El compañero revisa el PR, deja comentarios o aprueba, y se realiza **Squash and merge** (o **Merge pull request**) hacia `dev`.
6. Cuando un hito completo funciona en `dev`, se abre un PR de `dev` hacia `main`.
