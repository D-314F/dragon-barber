![Dragon Barber Banner](./docs/assets/dragon-barber-banner.jpg)

# Dragon Barber

Plataforma web integral para la gestión operativa y comercial de barberías y peluquerías: agendamiento de citas híbrido (online y manual), control real de disponibilidad por barbero evitando cruces, catálogo de servicios, historial de clientes y módulo de caja/cobros.

---

## Alcance y Módulos Principales

- **Autenticación y Roles (RBAC):** Registro/inicio de sesión con JWT (`accessToken` + `refreshToken` en cookie `HttpOnly`) para `admin`, `barber` y `client`.
- **Sede Única Escalable:** Diseñado para operar una sede desde el día 1 con tabla `branches` y `branch_id` listo para crecer a multi-sede.
- **Barberos y Horarios:** Turnos semanales por barbero (`barber_schedules`) y bloqueos puntuales (`barber_time_off`).
- **Agenda sin Cruces:** Cálculo de disponibilidad real en tiempo real y reservas híbridas (cliente online + recepción/barbero manual).
- **Servicios y Precios:** Catálogo con duración exacta en minutos y precios almacenados en centavos (`INTEGER`) para evitar errores de redondeo.
- **Clientes e Historial:** Seguimiento de citas pasadas, próximas y estado (`pending`, `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show`).
- **Caja y Reportes:** Registro de cobros (`cash`, `card`, `transfer`) y exportación de reportes a PDF/Excel.

---

## Stack Tecnológico

| Capa | Tecnología | Propósito |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite 8 + Tailwind CSS v4 | UI modular con tokens CSS (`tokens.css` → `semantic.css` → `global.css`) y objetivos táctiles Material Design 3 (`>= 48px`) |
| **Tablas / Validación / Exportación** | TanStack Table v8, Zod v4, jsPDF, SheetJS (`xlsx`) | Tablas dinámicas, validación de formularios y reportes |
| **Backend** | Node.js 24 (ESM) + Express + Zod | API REST modular en 4 capas (`routes -> controller -> service -> repository`) |
| **Base de Datos** | PostgreSQL (Neon / Supabase) + `pg` | SQL explícito con migraciones versionadas y control transaccional |

---

## Estructura del Repositorio

```text
dragon-barber/
├── docs/                  # Arquitectura, modelo SQL y flujo Git del equipo
├── frontend/              # Aplicación React 19 + Vite 8 + Tailwind v4
│   ├── public/            # Archivos estáticos públicos
│   └── src/
│       ├── app/           # Router, providers y layout principal
│       ├── assets/        # Recursos visuales de marca
│       ├── features/      # Módulos funcionales (auth, appointments, barbers, etc.)
│       └── shared/        # Componentes UI reutilizables y capa de estilos CSS
├── backend/               # API Node.js + PostgreSQL
│   └── src/
│       ├── config/        # Variables de entorno validadas y pool PostgreSQL
│       ├── db/            # Migraciones SQL y seeds
│       ├── middlewares/   # JWT, RBAC, validación Zod y manejo de errores
│       └── modules/       # Módulos de negocio por capas
└── README.md
```

---

## Arranque Rápido (Desarrollo Local)

### 1. Clonar el repositorio
```bash
git clone <URL_DEL_REPOSITORIO>
cd dragon-barber
git checkout dev
```

### 2. Configurar Frontend
```bash
cd frontend
cp .env.example .env.development
npm install
npm run dev
```

### 3. Configurar Backend *(disponible desde Fase 1)*
```bash
cd backend
cp .env.example .env
# Completar DATABASE_URL (Neon/Supabase) y secretos JWT
```

---

## Equipo y Documentación

- **Tech Lead:** Fabián Guzmán
- **Desarrollador Full-Stack:** Juan José Tejada
- **Arquitectura y Modelo de Datos:** [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- **Flujo Git y Pull Requests:** [docs/GIT_WORKFLOW.md](./docs/GIT_WORKFLOW.md)
