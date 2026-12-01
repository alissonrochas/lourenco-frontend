import { NavLink, Outlet, useLocation } from 'react-router'

export function SiteLayout() {
  const publicRoute = useLocation().pathname === '/'
  return (
    <div className={`site-shell ${publicRoute ? 'site-shell-public' : ''}`}>
      <a className="skip-link" href="#main-content">Ir para o conteúdo principal</a>
      <header className="site-header">
        <NavLink
          to="/"
          className="site-brand"
          aria-label="Lourenço Barbearia, início"
        >
          <span className="brand-monogram" aria-hidden="true">
            L
          </span>
          <span>
            LOURENÇO<small>BARBEARIA</small>
          </span>
        </NavLink>
      </header>
      <main className="site-content" id="main-content" tabIndex={-1} aria-label="Conteúdo principal">
        <section className={publicRoute ? 'booking-panel' : 'admin-panel admin-panel-agenda'} aria-labelledby={publicRoute ? 'public-booking-title' : undefined}>
          <Outlet />
        </section>
      </main>
      {!publicRoute && (
        <footer className="site-footer">
          <span className="footer-brand">Lourenço Barbearia</span> <span>Feito para cuidar do seu tempo.</span>
        </footer>
      )}
    </div>
  )
}
