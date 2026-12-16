# Arquitectura de Software — Dragon Barber

Este documento define las decisiones técnicas, la estructura de capas y el modelo de datos acordados en la **Fase 0** para que ambos desarrolladores trabajen sobre contratos claros y sin duplicación de lógica.

---

## 1. Decisiones Arquitectónicas Base

| Área | Decisión | Justificación |
| :--- | :--- | :--- |
| **Alcance inicial** | Sede única escalable | Arranca operando 1 barbería por defecto, pero incluye la tabla `branches` y `branch_id` en las tablas operativas para escalar a multi-sede sin reescribir el esquema. |
| **Base de datos** | PostgreSQL en la nube (Neon / Supabase) + `pg` | Ambos desarrolladores comparten entorno de desarrollo sin instalaciones locales complejas, usando SQL explícito, migraciones versionadas y transacciones para evitar cruces de citas. |
| **Autenticación y RBAC** | Email + contraseña, JWT (`accessToken` + `refreshToken` en cookie `HttpOnly`) | `accessToken` de corta duración en memoria/header y `refreshToken` en cookie `HttpOnly` (protección frente a XSS) persistido en `refresh_tokens` para permitir revocación y cierre de sesión real. Roles: `admin`, `barber`, `client`. |
| **Agendamiento** | Híbrido (online + manual) | Los clientes se auto-agendan desde la web y recepción/barberos pueden registrar citas presenciales o telefónicas (`source`: `online` \| `manual`). |
| **Diseño UI** | React 19 + Tailwind v4 + Tokens CSS + Material Design 3 | Jerarquía `tokens.css` → `semantic.css` → `global.css`, cero colores hardcodeados y controles interactivos con área táctil mínima de `48px` (`--touch-target-min`). |

---

## 2. Arquitectura por Capas

### Frontend (`frontend/src/`)
- **`app/`**: Enrutador principal, proveedores globales (`AuthContext`), layouts por rol y guardas de ruta.
- **`features/`**: Módulos independientes por dominio (`auth`, `appointments`, `barbers`, `services`, `clients`, `cashbox`). Cada feature agrupa sus vistas, hooks y llamadas a API.
- **`shared/`**:
  - `shared/styles/`: `tokens.css` (primitivos obsidiana/oro cepillado), `semantic.css` (roles de color/superficie) y `global.css` (`@theme` Tailwind v4 y utilidades base MD3).
  - `shared/ui/`: Componentes reutilizables (`Button`, `Input`, `Modal`, `DataTable`, etc.) con altura mínima `48px`.
  - `shared/api/` y `shared/utils/`: Cliente HTTP centralizado con manejo de refresh de sesión y formateadores comunes (moneda, fechas).

### Backend (`backend/src/`)
Cada módulo de negocio (`auth`, `branches`, `barbers`, `services`, `appointments`, `clients`, `payments`) sigue estrictamente **4 capas**:

```text
HTTP Request
   │
   ▼
routes.js       ──► Define endpoints, middlewares de auth (JWT), RBAC (requireRole) y validación Zod
   │
   ▼
controller.js   ──► Extrae req.body/params/user y retorna respuestas HTTP estandarizadas
   │
   ▼
service.js      ──► Reglas de negocio (cálculo de disponibilidad real, transiciones de cita, transacciones)
   │
   ▼
repository.js   ──► Consultas SQL parametrizadas contra PostgreSQL (cero lógica de negocio HTTP)
```

---

## 3. Modelo de Datos Base (PostgreSQL)

> **Reglas globales de esquema:**
> - Todo valor monetario se almacena en **centavos (`INTEGER`)** (`price_cents`, `amount_cents`), nunca en `FLOAT`.
> - Toda fecha/hora de evento se almacena en **`TIMESTAMPTZ` (UTC)**.

| Tabla | Propósito | Columnas / Restricciones Clave |
| :--- | :--- | :--- |
| `branches` | Sedes de la barbería | `id`, `name`, `address`, `phone`, `timezone`, `is_active` |
| `users` | Usuarios del sistema | `id`, `branch_id`, `full_name`, `email` (UNIQUE), `phone`, `password_hash`, `role` (`admin` \| `barber` \| `client`), `is_active` |
| `barber_schedules` | Turnos semanales por barbero | `id`, `branch_id`, `barber_id`, `day_of_week` (0-6), `start_time`, `end_time` (soporta turnos partidos) |
| `barber_time_off` | Bloqueos y descansos puntuales | `id`, `branch_id`, `barber_id`, `start_at`, `end_at`, `reason` |
| `services` | Catálogo de servicios | `id`, `branch_id`, `name`, `description`, `duration_minutes`, `price_cents`, `is_active` |
| `appointments` | Citas agendadas | `id`, `branch_id`, `client_id`, `barber_id`, `service_id`, `start_at`, `end_at`, `status` (`pending`, `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show`), `source` (`online`, `manual`), `notes` |
| `payments` | Registro de caja y cobros | `id`, `branch_id`, `appointment_id`, `amount_cents`, `method` (`cash`, `card`, `transfer`), `recorded_by`, `paid_at` |
| `refresh_tokens` | Control de sesiones | `id`, `user_id`, `token_hash`, `expires_at`, `revoked_at` |

---

## 4. División de Trabajo (Equipo de 2 Desarrolladores)

### Fase 1 — Cimientos Compartidos
- **Tech Lead (Fabián):** Base de `backend/` (Express, pool `pg`, runner de migraciones SQL, Auth JWT + RBAC) y base de `frontend/src/shared/` (cliente HTTP con refresh automático, `AuthContext`).
- **Juan José Tejada:** Layout principal en `frontend/src/app/` (Sidebar/Navbar responsive), componentes base en `frontend/src/shared/ui/` y vistas base por módulo.

### Fase 2 — Módulos en Paralelo
- **Tech Lead (Fabián):** `barbers` (horarios y bloqueos) + `appointments` (motor de disponibilidad real sin cruces y agenda híbrida).
- **Juan José Tejada:** `services` (catálogo) + `clients` (historial) + `payments` (caja, cobros y exportación PDF/Excel).
