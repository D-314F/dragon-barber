import dragonLogo from '@/assets/dragon-barber-logo.jpg'

function App() {
  return (
    <main className="min-h-screen bg-bg-app text-text-primary flex items-center justify-center p-6">
      <section className="w-full max-w-xl rounded-2xl bg-bg-surface border border-border-brand p-8 text-center shadow-2xl">
        <img
          src={dragonLogo}
          alt="Logo oficial de Dragon Barber"
          className="mx-auto mb-6 w-full max-w-sm rounded-xl border border-border-subtle object-cover"
        />

        <span className="inline-flex items-center rounded-full border border-border-brand px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-brand-primary">
          Fase 0 — Entorno base listo
        </span>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-text-primary">
          Dragon Barber
        </h1>

        <p className="mt-2 text-sm text-text-muted">
          Plataforma de gestión de barbería, agenda sin cruces, clientes y caja.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <span className="touch-target inline-flex items-center justify-center rounded-lg bg-bg-elevated border border-border-subtle px-5 text-sm font-medium text-text-secondary">
            React 19 + Tailwind v4
          </span>
          <span className="touch-target inline-flex items-center justify-center rounded-lg bg-bg-elevated border border-border-subtle px-5 text-sm font-medium text-text-secondary">
            MD3 Touch Target &ge; 48px
          </span>
        </div>
      </section>
    </main>
  )
}

export default App
