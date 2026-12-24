import React, { lazy, Suspense, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import './styles/theme.css'
import './styles/site.css'
const Home = lazy(() => import('./Home'))
const Menu = lazy(() => import('./menu/MenuPage'))
const QR = lazy(() => import('./QR'))

function App() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.title =
      (pathname.includes('menu') ? 'Menu' : pathname.includes('qr') ? 'Table QR' : 'Seawoods') +
      ' · Café 70°'
  }, [pathname])
  return (
    <Suspense fallback={null}>
      <Routes>
        {['/', '/index.html'].map((path) => (
          <Route key={path} path={path} element={<Home />} />
        ))}
        {['/menu', '/menu.html'].map((path) => (
          <Route key={path} path={path} element={<Menu />} />
        ))}
        {['/qr', '/qr.html'].map((path) => (
          <Route key={path} path={path} element={<QR />} />
        ))}
        <Route
          path="*"
          element={
            <div className="landing">
              <main className="wrap section">
                <p className="eyebrow">Café 70° · 404</p>
                <h1>Off the menu.</h1>
                <div className="actions">
                  <Link className="pill" to="/menu">
                    Explore menu
                  </Link>
                  <Link to="/">Café home</Link>
                </div>
              </main>
            </div>
          }
        />
      </Routes>
    </Suspense>
  )
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
